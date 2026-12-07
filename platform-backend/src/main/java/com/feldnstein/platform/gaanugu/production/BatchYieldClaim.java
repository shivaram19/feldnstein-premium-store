package com.feldnstein.platform.gaanugu.production;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/**
 * Seed → oil volume claim for a production batch (ADR-0041). The numbers are
 * a SNAPSHOT taken at claim creation: a published claim is a historical
 * assertion about what the batch recorded, not a live query — batch edits
 * after claiming are caught by the recompute check at approval time.
 */
@Entity
@Table(name = "batch_yield_claim")
public class BatchYieldClaim extends PanacheEntity {

    public enum ClaimStatus { DRAFT, PENDING, APPROVED, REJECTED }

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id", nullable = false)
    public ProductionBatch batch;

    @Column(name = "seeds_kg", nullable = false, precision = 12, scale = 2)
    public BigDecimal seedsKg;

    /** oil_yield_litres × 1000, bound at claim time. */
    @Column(name = "oil_ml", nullable = false, precision = 14, scale = 2)
    public BigDecimal oilMl;

    /** oil_ml ÷ seeds_kg, bound at claim time. */
    @Column(name = "ml_per_kg", nullable = false, precision = 12, scale = 2)
    public BigDecimal mlPerKg;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    public ClaimStatus status = ClaimStatus.DRAFT;

    @Column(name = "submitted_by", length = 128)
    public String submittedBy;

    @Column(name = "submitted_at")
    public Instant submittedAt;

    @Column(name = "reviewed_by", length = 128)
    public String reviewedBy;

    @Column(name = "reviewed_at")
    public Instant reviewedAt;

    @Column(name = "reject_reason", length = 500)
    public String rejectReason;

    @Column(name = "created_at", nullable = false)
    public Instant createdAt = Instant.now();

    /** Snapshot a batch's recorded figures into a fresh DRAFT claim. */
    public static BatchYieldClaim fromBatch(ProductionBatch batch) {
        BigDecimal litres = batch.oilYieldLitres;
        if (litres == null || litres.signum() <= 0) {
            throw new IllegalArgumentException("batch has no recorded oil yield");
        }
        BatchYieldClaim claim = new BatchYieldClaim();
        claim.batch = batch;
        claim.seedsKg = batch.seedQtyKg;
        claim.oilMl = litres.multiply(BigDecimal.valueOf(1000));
        claim.mlPerKg = claim.oilMl.divide(batch.seedQtyKg, 2, RoundingMode.HALF_UP);
        return claim;
    }

    /** True while the claim's snapshot still matches the batch's live values. */
    public boolean matchesBatch() {
        return batch.seedQtyKg.compareTo(seedsKg) == 0
                && batch.oilYieldLitres != null
                && batch.oilYieldLitres.multiply(BigDecimal.valueOf(1000)).compareTo(oilMl) == 0;
    }
}
