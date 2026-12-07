package com.feldnstein.platform.observability;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.core.Response;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** ADR-0042 ingestion contract: idempotent run upsert, event-sequence merge,
 *  payload dedupe, top-K listing, and late-materialized payload reads. */
@QuarkusTest
class AgentRunResourceTest {

    @jakarta.inject.Inject AgentRunResource resource;

    private String key(String tag) {
        return "test-" + tag + "-" + System.nanoTime();
    }

    private Response createRun(String key) {
        return createRun(key, "ui-perception");
    }

    private Response createRun(String key, String pipeline) {
        return resource.upsertRun(new AgentRunResource.RunUpsert(
                key, pipeline, "http://localhost/", "RUNNING",
                "2026-12-07T04:00:00Z", null, Map.of("total", 45), Map.of("branch", "main")));
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void runUpsertIsIdempotentByRunKey() {
        String k = key("upsert");
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(k);
            assertEquals(201, createRun(k).getStatus());
            Response again = createRun(k); // same key → 200, no duplicate
            assertEquals(200, again.getStatus());
            assertEquals(1L, AgentRun.count("runKey = ?1", k));
            // Final status + summary merge onto the same row.
            resource.upsertRun(new AgentRunResource.RunUpsert(
                    k, "ui-perception", null, "PASSED",
                    null, "2026-12-07T04:01:00Z", Map.of("failed", 0), null));
            AgentRun run = AgentRun.findByKey(k);
            assertEquals("PASSED", run.status);
            // Summary is replaced wholesale on re-post (clients re-send the
            // full summary; no field-merge surprises).
            assertEquals(0, ((Number) run.summary.get("failed")).intValue());
            assertEquals(1, run.summary.size());
        });
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void eventsMergeByHighestSeqPerSpan() {
        String k = key("events");
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(k);
            createRun(k);
            Map<String, Object> r1 = resource.postEvents(k, List.of(
                    new AgentRunResource.EventInput("home.contrast.mobile", 0, "CHECK", "RUNNING",
                            "2026-12-07T04:00:01Z", null, null, null),
                    new AgentRunResource.EventInput("home.contrast.mobile", 1, "CHECK", "PASS",
                            "2026-12-07T04:00:01Z", "2026-12-07T04:00:02Z", "0 violations", Map.of("value", 0)),
                    new AgentRunResource.EventInput("home.tap-targets.mobile", 1, "CHECK", "FAIL",
                            null, null, "too small", Map.of("value", 36))));
            assertEquals(3, ((Number) r1.get("inserted")).intValue());
            // Re-post the same batch → all duplicates ignored.
            Map<String, Object> r2 = resource.postEvents(k, List.of(
                    new AgentRunResource.EventInput("home.contrast.mobile", 1, "CHECK", "PASS",
                            null, null, null, null)));
            assertEquals(0, ((Number) r2.get("inserted")).intValue());
        });
        QuarkusTransaction.requiringNew().run(() -> {
            @SuppressWarnings("unchecked")
            Map<String, Object> detail = (Map<String, Object>) resource.detail(k).getEntity();
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> spans = (List<Map<String, Object>>) detail.get("spans");
            assertEquals(2, spans.size()); // merged: one row per spanKey
            Map<String, Object> contrast = spans.stream()
                    .filter(s -> s.get("spanKey").equals("home.contrast.mobile")).findFirst().orElseThrow();
            assertEquals(1, ((Number) contrast.get("seq")).intValue()); // highest seq wins
            assertEquals("PASS", contrast.get("status"));
        });
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void payloadsDedeupeAndReadBackLate() {
        String k = key("payload");
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(k);
            createRun(k);
            Response first = resource.postPayload(k,
                    new AgentRunResource.PayloadInput("dom", "sha-1", "<html>big</html>"));
            assertEquals(201, first.getStatus());
            @SuppressWarnings("unchecked")
            long id = ((Number) ((Map<String, Object>) first.getEntity()).get("id")).longValue();
            Response second = resource.postPayload(k,
                    new AgentRunResource.PayloadInput("dom", "sha-1", "<html>big</html>"));
            assertEquals(200, second.getStatus());
            @SuppressWarnings("unchecked")
            long sameId = ((Number) ((Map<String, Object>) second.getEntity()).get("id")).longValue();
            assertEquals(id, sameId);
            // Detail returns the pointer, not the bytes; the payload endpoint
            // is the only path that materializes the body.
            @SuppressWarnings("unchecked")
            Map<String, Object> detail = (Map<String, Object>) resource.detail(k).getEntity();
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> pointers = (List<Map<String, Object>>) detail.get("payloads");
            assertEquals(1, pointers.size());
            assertEquals("dom", pointers.get(0).get("kind"));
            assertEquals("<html>big</html>", resource.payloadBody(k, id));
        });
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void listIsLatestFirstPerPipeline() {
        String a = key("a"), b = key("b");
        QuarkusTransaction.requiringNew().run(() -> {
            cleanup(a); cleanup(b);
            resource.upsertRun(new AgentRunResource.RunUpsert(
                    a, "list-test", null, "RUNNING", "2026-12-07T05:00:00Z", null, null, null));
            resource.upsertRun(new AgentRunResource.RunUpsert(
                    b, "list-test", null, "RUNNING", "2026-12-07T05:01:00Z", null, null, null));
        });
        QuarkusTransaction.requiringNew().run(() -> {
            List<Map<String, Object>> rows = resource.list("list-test", null, 10);
            // Latest started_at first, tie-free because timestamps differ.
            assertEquals(2, rows.size());
            assertEquals(b, rows.get(0).get("runKey"));
            assertEquals(a, rows.get(1).get("runKey"));
        });
    }

    @Test
    @TestSecurity(user = "admin-1", roles = "ADMIN")
    void unknownRunIs404() {
        assertThrows(NotFoundException.class,
                () -> resource.detail("no-such-run-" + System.nanoTime()));
    }

    private void cleanup(String runKey) {
        AgentRun existing = AgentRun.findByKey(runKey);
        if (existing != null) {
            AgentSpanEvent.delete("runId = ?1", existing.id);
            AgentPayload.delete("runId = ?1", existing.id);
            AgentRun.delete("runKey = ?1", runKey);
        }
    }
}
