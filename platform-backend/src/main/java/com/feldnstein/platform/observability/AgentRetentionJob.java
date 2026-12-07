package com.feldnstein.platform.observability;

import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.scheduler.Scheduled;
import io.quarkus.arc.Unremovable;
import jakarta.enterprise.context.ApplicationScoped;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Nightly retention for the agent observability store (ADR-0042): age
 * classes die in order — payloads after 30 d, span events after 90 d, run
 * headers after 1 y. Run/span rows are never rewritten to apply retention
 * (the "delete vector" idea at single-node scale: deletes happen as plain
 * DELETEs on the oldest class only, newest data untouched).
 *
 * Lives in its own unsecured bean: @Scheduled threads carry no security
 * identity (same reasoning as ReportScheduler).
 */
@Unremovable
@ApplicationScoped
public class AgentRetentionJob {

    @Scheduled(cron = "0 27 3 * * ?")
    void purgeExpired() {
        QuarkusTransaction.requiringNew().run(() -> {
            Instant payloadCutoff = Instant.now().minus(30, ChronoUnit.DAYS);
            AgentPayload.delete("createdAt < ?1", payloadCutoff);

            Instant spanCutoff = Instant.now().minus(90, ChronoUnit.DAYS);
            AgentSpanEvent.delete("startedAt < ?1", spanCutoff);

            Instant runCutoff = Instant.now().minus(365, ChronoUnit.DAYS);
            AgentRun.delete("startedAt < ?1", runCutoff);
        });
    }
}
