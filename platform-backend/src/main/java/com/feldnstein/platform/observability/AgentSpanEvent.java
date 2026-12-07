package com.feldnstein.platform.observability;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.Map;

/**
 * One event of a span's event sequence (ADR-0042, SmithDB's multi-event runs
 * at single-node scale): a long check can emit a start event and a result
 * event separately. Spans are reconstructed at read time by taking the
 * highest-seq event per (run, span_key). Events are immutable — corrections
 * are new events with a higher seq, never updates.
 */
@Entity
@Table(name = "agent_span_event")
public class AgentSpanEvent extends PanacheEntity {

    @Column(name = "run_id", nullable = false)
    public Long runId;

    @Column(name = "span_key", nullable = false, length = 160)
    public String spanKey;

    @Column(name = "seq", nullable = false)
    public int seq;

    @Column(name = "kind", nullable = false, length = 16)
    public String kind = "CHECK";

    @Column(name = "status", length = 16)
    public String status;

    @Column(name = "started_at", nullable = false)
    public Instant startedAt = Instant.now();

    @Column(name = "finished_at")
    public Instant finishedAt;

    @Column(name = "message", length = 500)
    public String message;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "meta")
    public Map<String, Object> meta;
}
