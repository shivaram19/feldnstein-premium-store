package com.feldnstein.platform.gaanugu.production;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.Optional;

@ApplicationScoped
public class BatchYieldClaimRepository implements PanacheRepository<BatchYieldClaim> {

    /**
     * The open claim for this batch, if any: DRAFT (someone is already
     * working it), PENDING (awaiting review), or APPROVED (published).
     * REJECTED claims do not count — they freed the batch for a fresh claim.
     */
    public Optional<BatchYieldClaim> liveClaim(Long batchId) {
        return find("batch.id = ?1 and status <> ?2 order by createdAt desc",
                batchId, BatchYieldClaim.ClaimStatus.REJECTED)
                .firstResultOptional();
    }

    /** Latest approved claim for a batch (public provenance payload). */
    public Optional<BatchYieldClaim> approvedFor(Long batchId) {
        return find("batch.id = ?1 and status = ?2 order by reviewedAt desc",
                batchId, BatchYieldClaim.ClaimStatus.APPROVED)
                .firstResultOptional();
    }
}
