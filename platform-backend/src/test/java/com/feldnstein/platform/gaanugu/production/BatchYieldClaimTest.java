package com.feldnstein.platform.gaanugu.production;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.feldnstein.platform.gaanugu.catalog.CatalogInfoService;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.core.Response;
import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/**
 * ADR-0041 gate economics: snapshot computation, lifecycle transitions,
 * four-eyes approval, recompute-on-approve, and the public payload rule
 * (figures appear only via an APPROVED claim).
 */
@QuarkusTest
class BatchYieldClaimTest {

    @Inject BatchYieldClaimResource resource;
    @Inject BatchYieldClaimRepository claims;
    @Inject CatalogInfoService catalog;

    // V23 seed: B-2026-042 (140 kg -> 31.2 L) is the RELEASED groundnut batch.
    // Resolved by code, not id — V2 seeded B-2026-101 first and owns id 1.
    private long batchId() {
        return ProductionBatch.<ProductionBatch>find("batchCode", "B-2026-042").firstResult().id;
    }

    @Test
    @TestSecurity(user = "operator-1", roles = "OPERATOR")
    void claimSnapshotsComputedFigures() {
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(batchId());
            Response r = resource.createFromBatch(batchId());
            assertEquals(201, r.getStatus());
            @SuppressWarnings("unchecked")
            Map<String, Object> view = (Map<String, Object>) r.getEntity();
            assertEquals("DRAFT", view.get("status"));
            assertEquals(0, ((BigDecimal) view.get("seedsKg")).compareTo(new BigDecimal("140.00")));
            assertEquals(0, ((BigDecimal) view.get("oilMl")).compareTo(new BigDecimal("31200")));
            // 31200 / 140 = 222.857... -> 222.86 (HALF_UP)
            assertEquals(0, ((BigDecimal) view.get("mlPerKg")).compareTo(new BigDecimal("222.86")));
        });
    }

    @Test
    @TestSecurity(user = "operator-1", roles = "OPERATOR")
    void duplicateLiveClaimIsRefused() {
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(batchId());
            resource.createFromBatch(batchId());
        });
        // Bare call: the resource method's own tx rolls back with the 409.
        assertThrows(jakarta.ws.rs.ClientErrorException.class,
                () -> resource.createFromBatch(batchId()));
        QuarkusTransaction.requiringNew().run(() -> cleanup(batchId()));
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void submitterCannotApproveOwnClaim() {
        long[] id = new long[1];
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(batchId());
            id[0] = createdId(resource.createFromBatch(batchId()));
            resource.submit(id[0]); // submittedBy = admin-1
        });
        // Same identity for both acts — four-eyes fires. Bare call (no outer
        // tx): the resource method's own tx rolls back with the exception.
        assertThrows(ForbiddenException.class, () -> resource.approve(id[0]));
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void batchEditAfterClaimForcesFreshClaim() {
        long[] id = new long[1];
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(batchId());
            id[0] = createdId(resource.createFromBatch(batchId()));
            resource.submit(id[0]);
            // Pass four-eyes so the approve reaches the recompute check.
            claims.findById(id[0]).submittedBy = "operator-1";
        });
        // Late batch correction: yield restated 31.2 -> 30.9 L.
        QuarkusTransaction.requiringNew().run(() ->
                ProductionBatch.<ProductionBatch>findById(batchId()).oilYieldLitres = new BigDecimal("30.9"));
        assertThrows(jakarta.ws.rs.ClientErrorException.class, () -> resource.approve(id[0]));
        // Restore the seed figures so later tests see the original batch.
        QuarkusTransaction.requiringNew().run(() ->
                ProductionBatch.<ProductionBatch>findById(batchId()).oilYieldLitres = new BigDecimal("31.2"));
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void approvedClaimPublishesFiguresOnlyAfterApproval() {
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(batchId());
            // Before any claim: the public payload must carry no figures.
            Optional<Map<String, Object>> before = catalog.currentReleasedBatch(1L);
            assertTrue(before.isPresent());
            assertFalse(before.get().containsKey("mlPerKg"));

            long id = createdId(resource.createFromBatch(batchId()));
            resource.submit(id);
            BatchYieldClaim claim = claims.findById(id);
            claim.submittedBy = "operator-1";
            Response approved = resource.approve(id);
            assertEquals("APPROVED", ((Map<?, ?>) approved.getEntity()).get("status"));

            Optional<Map<String, Object>> after = catalog.currentReleasedBatch(1L);
            assertTrue(after.isPresent());
            assertEquals(0, ((BigDecimal) after.get().get("seedsKg")).compareTo(new BigDecimal("140")));
            assertEquals(0, ((BigDecimal) after.get().get("oilMl")).compareTo(new BigDecimal("31200")));
            assertEquals(0, ((BigDecimal) after.get().get("mlPerKg")).compareTo(new BigDecimal("222.86")));
        });
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void rejectedClaimWithdrawsFigures() {
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(batchId());
            long id = createdId(resource.createFromBatch(batchId()));
            resource.submit(id);
            BatchYieldClaim claim = claims.findById(id);
            claim.submittedBy = "operator-1";
            resource.reject(id, new BatchYieldClaimResource.RejectRequest("yield unverifiable"));
            assertEquals(BatchYieldClaim.ClaimStatus.REJECTED, claims.findById(id).status);
            assertFalse(catalog.currentReleasedBatch(1L).get().containsKey("mlPerKg"));
            // Rejection frees the batch for a fresh claim.
            Response fresh = resource.createFromBatch(batchId());
            assertEquals(201, fresh.getStatus());
        });
    }

    private long createdId(Response r) {
        return ((Number) ((Map<?, ?>) r.getEntity()).get("id")).longValue();
    }

    private void cleanup(long batchId) {
        claims.delete("batch.id = ?1", batchId);
    }
}
