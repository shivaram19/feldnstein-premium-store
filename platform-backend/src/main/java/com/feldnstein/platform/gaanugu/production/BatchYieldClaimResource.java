package com.feldnstein.platform.gaanugu.production;

import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Admin surface for batch yield claims (ADR-0041): the seed → oil figures
 * that may appear on the public PDP. OPERATOR creates/submits, ADMIN
 * approves/rejects; approval recomputes the snapshot against the batch so a
 * silently edited batch can never publish stale economics.
 */
@Path("/g/batch-yield-claims")
@ApplicationScoped
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class BatchYieldClaimResource {

    @Inject BatchYieldClaimRepository claims;
    @Inject SecurityIdentity identity;

    @GET
    @RolesAllowed({"ADMIN", "OPERATOR"})
    @Transactional
    public List<Map<String, Object>> list(@QueryParam("status") String status,
                                          @QueryParam("batchId") Long batchId) {
        List<BatchYieldClaim> rows;
        if (batchId != null && status != null && !status.isBlank()) {
            rows = claims.list("batch.id = ?1 and status = ?2 order by createdAt desc", batchId,
                    BatchYieldClaim.ClaimStatus.valueOf(status));
        } else if (batchId != null) {
            rows = claims.list("batch.id = ?1 order by createdAt desc", batchId);
        } else if (status != null && !status.isBlank()) {
            rows = claims.list("status = ?1 order by createdAt desc",
                    BatchYieldClaim.ClaimStatus.valueOf(status));
        } else {
            rows = claims.list("order by createdAt desc");
        }
        List<Map<String, Object>> out = new ArrayList<>(rows.size());
        for (BatchYieldClaim c : rows) out.add(view(c));
        return out;
    }

    /** Snapshot a batch's recorded seed/yield figures into a DRAFT claim. */
    @POST
    @Path("/from-batch/{batchId}")
    @RolesAllowed({"ADMIN", "OPERATOR"})
    @Transactional
    public Response createFromBatch(@PathParam("batchId") Long batchId) {
        ProductionBatch batch = ProductionBatch.findById(batchId);
        if (batch == null) throw new NotFoundException("batch not found");
        if (batch.seedQtyKg == null || batch.seedQtyKg.signum() <= 0) {
            throw new BadRequestException("batch has no recorded seed quantity");
        }
        claims.liveClaim(batchId).ifPresent(live -> {
            throw new ClientErrorException("a " + live.status + " claim already exists for this batch", Response.Status.CONFLICT);
        });
        BatchYieldClaim claim;
        try {
            claim = BatchYieldClaim.fromBatch(batch);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(e.getMessage());
        }
        claims.persist(claim);
        return Response.status(201).entity(view(claim)).build();
    }

    @POST
    @Path("/{id}/submit")
    @RolesAllowed({"ADMIN", "OPERATOR"})
    @Transactional
    public Response submit(@PathParam("id") Long id) {
        BatchYieldClaim claim = claimOr404(id);
        if (claim.status != BatchYieldClaim.ClaimStatus.DRAFT) {
            throw new ClientErrorException("only DRAFT claims can be submitted", Response.Status.CONFLICT);
        }
        claim.status = BatchYieldClaim.ClaimStatus.PENDING;
        claim.submittedBy = actor();
        claim.submittedAt = Instant.now();
        return Response.ok(view(claim)).build();
    }

    /** Approve: four-eyes + recompute check (ADR-0041). */
    @POST
    @Path("/{id}/approve")
    @RolesAllowed("ADMIN")
    @Transactional
    public Response approve(@PathParam("id") Long id) {
        BatchYieldClaim claim = claimOr404(id);
        if (claim.status != BatchYieldClaim.ClaimStatus.PENDING) {
            throw new ClientErrorException("only PENDING claims can be approved", Response.Status.CONFLICT);
        }
        if (claim.submittedBy != null && claim.submittedBy.equals(actor())) {
            throw new ForbiddenException("submitter cannot approve their own claim");
        }
        if (!claim.matchesBatch()) {
            throw new ClientErrorException(
                    "batch figures changed after this claim was created — create a fresh claim", Response.Status.CONFLICT);
        }
        claim.status = BatchYieldClaim.ClaimStatus.APPROVED;
        claim.reviewedBy = actor();
        claim.reviewedAt = Instant.now();
        claim.rejectReason = null;
        return Response.ok(view(claim)).build();
    }

    public record RejectRequest(String reason) {}

    @POST
    @Path("/{id}/reject")
    @RolesAllowed("ADMIN")
    @Transactional
    public Response reject(@PathParam("id") Long id, RejectRequest body) {
        String reason = body == null ? "" : body.reason() == null ? "" : body.reason();
        BatchYieldClaim claim = claimOr404(id);
        if (claim.status != BatchYieldClaim.ClaimStatus.PENDING) {
            throw new ClientErrorException("only PENDING claims can be rejected", Response.Status.CONFLICT);
        }
        claim.status = BatchYieldClaim.ClaimStatus.REJECTED;
        claim.reviewedBy = actor();
        claim.reviewedAt = Instant.now();
        claim.rejectReason = reason.isBlank() ? null : reason;
        return Response.ok(view(claim)).build();
    }

    private BatchYieldClaim claimOr404(Long id) {
        BatchYieldClaim claim = claims.findById(id);
        if (claim == null) throw new NotFoundException("claim not found");
        return claim;
    }

    private String actor() {
        return identity == null || identity.isAnonymous() ? "system" : identity.getPrincipal().getName();
    }

    /** Explicit view — never serialize the lazy batch graph to the admin SPA. */
    private Map<String, Object> view(BatchYieldClaim c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.id);
        m.put("batchId", c.batch.id);
        m.put("batchCode", c.batch.batchCode);
        m.put("productName", c.batch.product == null ? null : c.batch.product.name);
        m.put("seedsKg", c.seedsKg);
        m.put("oilMl", c.oilMl);
        m.put("mlPerKg", c.mlPerKg);
        m.put("status", c.status.name());
        m.put("submittedBy", c.submittedBy);
        m.put("submittedAt", c.submittedAt == null ? null : c.submittedAt.toString());
        m.put("reviewedBy", c.reviewedBy);
        m.put("reviewedAt", c.reviewedAt == null ? null : c.reviewedAt.toString());
        m.put("rejectReason", c.rejectReason);
        m.put("createdAt", c.createdAt.toString());
        return m;
    }
}
