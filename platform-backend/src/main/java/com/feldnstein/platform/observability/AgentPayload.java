package com.feldnstein.platform.observability;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Large per-run bodies — screenshots, DOM dumps, prompt text (ADR-0042).
 * List/detail queries return pointers only; bytes are fetched on projection
 * (late materialization — Abadi et al., ICDE 2007). `payloadKey` lets the
 * client dedupe re-posts (unique per run+kind when present).
 */
@Entity
@Table(name = "agent_payload")
public class AgentPayload extends PanacheEntity {

    @Column(name = "run_id", nullable = false)
    public Long runId;

    @Column(name = "kind", nullable = false, length = 32)
    public String kind;

    @Column(name = "payload_key", length = 96)
    public String payloadKey;

    @Column(name = "body", columnDefinition = "TEXT")
    public String body;

    @Column(name = "created_at", nullable = false)
    public Instant createdAt = Instant.now();
}
