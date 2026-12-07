package com.feldnstein.platform.observability;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.Instant;
import java.util.Map;

/** One agent pipeline execution (ADR-0042). Identified by a client-supplied
 *  idempotency key so re-posting a run never duplicates. */
@Entity
@Table(name = "agent_run")
public class AgentRun extends PanacheEntity {

    public enum RunStatus { RUNNING, PASSED, FAILED, ERROR }

    @Column(name = "run_key", unique = true, nullable = false, length = 64)
    public String runKey;

    @Column(name = "pipeline", nullable = false, length = 32)
    public String pipeline;

    @Column(name = "origin", length = 255)
    public String origin;

    @Column(name = "status", nullable = false, length = 16)
    public String status = RunStatus.RUNNING.name();

    @Column(name = "started_at", nullable = false)
    public Instant startedAt;

    @Column(name = "finished_at")
    public Instant finishedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "summary")
    public Map<String, Object> summary;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "meta")
    public Map<String, Object> meta;

    public static AgentRun findByKey(String runKey) {
        return find("runKey", runKey).firstResult();
    }
}
