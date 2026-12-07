package com.feldnstein.platform.observability;

import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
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
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Ingestion and read surface for the agent observability store (ADR-0042).
 * The agent scripts (ui-perception audit, TRAP) POST runs, span events, and
 * payloads; the admin console reads them back. All writes are idempotent:
 * runs upsert on run_key, events ignore duplicate (run, span_key, seq),
 * payloads dedupe on (run, kind, payload_key).
 */
@Path("/g/agent-runs")
@ApplicationScoped
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AgentRunResource {

    public record RunUpsert(String runKey, String pipeline, String origin, String status,
                            String startedAt, String finishedAt,
                            Map<String, Object> summary, Map<String, Object> meta) {}

    public record EventInput(String spanKey, Integer seq, String kind, String status,
                             String startedAt, String finishedAt, String message,
                             Map<String, Object> meta) {}

    public record PayloadInput(String kind, String payloadKey, String body) {}

    @POST
    @RolesAllowed("ADMIN")
    @Transactional
    public Response upsertRun(RunUpsert body) {
        if (body == null || body.runKey() == null || body.runKey().isBlank()
                || body.pipeline() == null || body.pipeline().isBlank()) {
            throw new BadRequestException("runKey and pipeline are required");
        }
        AgentRun run = AgentRun.findByKey(body.runKey());
        boolean created = run == null;
        if (created) {
            run = new AgentRun();
            run.runKey = body.runKey();
            run.pipeline = body.pipeline();
            run.startedAt = parseInstant(body.startedAt(), Instant.now());
            run.status = AgentRun.RunStatus.RUNNING.name();
            run.persist();
        }
        if (body.origin() != null) run.origin = body.origin();
        if (body.status() != null) run.status = body.status();
        if (body.startedAt() != null) run.startedAt = parseInstant(body.startedAt(), run.startedAt);
        if (body.finishedAt() != null) run.finishedAt = parseInstant(body.finishedAt(), null);
        if (body.summary() != null) run.summary = body.summary();
        if (body.meta() != null) run.meta = body.meta();
        return Response.status(created ? 201 : 200).entity(runView(run)).build();
    }

    /** Latest-N runs for a pipeline — the top-K read, backed by the
     *  (pipeline, started_at DESC) btree; never sorts the full table. */
    @GET
    @RolesAllowed("ADMIN")
    public List<Map<String, Object>> list(@QueryParam("pipeline") String pipeline,
                                          @QueryParam("status") String status,
                                          @QueryParam("limit") @DefaultValue("50") int limit) {
        StringBuilder query = new StringBuilder("1 = 1");
        Map<String, Object> params = new LinkedHashMap<>();
        if (pipeline != null && !pipeline.isBlank()) {
            query.append(" and pipeline = :pipeline");
            params.put("pipeline", pipeline);
        }
        if (status != null && !status.isBlank()) {
            query.append(" and status = :status");
            params.put("status", status);
        }
        List<AgentRun> rows = AgentRun.find(query.toString(), params)
                .page(0, Math.min(Math.max(limit, 1), 200)).list();
        rows.sort(Comparator.comparing((AgentRun r) -> r.startedAt).reversed());
        List<Map<String, Object>> out = new ArrayList<>(rows.size());
        for (AgentRun r : rows) out.add(runView(r));
        return out;
    }

    /** Run header + merged spans (highest-seq event per span_key) + payload
     *  pointers. Bodies are fetched per-payload — late materialization. */
    @GET
    @Path("/{runKey}")
    @RolesAllowed("ADMIN")
    public Response detail(@PathParam("runKey") String runKey) {
        AgentRun run = runOr404(runKey);
        Map<String, Object> view = runView(run);

        List<AgentSpanEvent> events = AgentSpanEvent
                .list("runId = ?1 order by spanKey asc, seq asc", run.id);
        Map<String, AgentSpanEvent> merged = new TreeMap<>();
        for (AgentSpanEvent e : events) merged.put(e.spanKey, e); // last wins by seq (ordered)
        List<Map<String, Object>> spans = new ArrayList<>(merged.size());
        for (AgentSpanEvent e : merged.values()) spans.add(spanView(e));
        view.put("spans", spans);

        List<Map<String, Object>> payloads = new ArrayList<>();
        for (AgentPayload p : AgentPayload.<AgentPayload>list("runId = ?1 order by id asc", run.id)) {
            Map<String, Object> pm = new LinkedHashMap<>();
            pm.put("id", p.id);
            pm.put("kind", p.kind);
            pm.put("payloadKey", p.payloadKey);
            pm.put("createdAt", p.createdAt.toString());
            pm.put("sizeChars", p.body == null ? 0 : p.body.length());
            payloads.add(pm);
        }
        view.put("payloads", payloads);
        return Response.ok(view).build();
    }

    /** Batch span-event ingestion; duplicates (run, span_key, seq) ignored. */
    @POST
    @Path("/{runKey}/events")
    @RolesAllowed("ADMIN")
    @Transactional
    public Map<String, Object> postEvents(@PathParam("runKey") String runKey, List<EventInput> events) {
        AgentRun run = runOr404(runKey);
        if (events == null) throw new BadRequestException("events array required");
        int inserted = 0;
        for (EventInput in : events) {
            if (in == null || in.spanKey() == null || in.spanKey().isBlank() || in.seq() == null) {
                throw new BadRequestException("each event needs spanKey and seq");
            }
            boolean exists = AgentSpanEvent.find(
                    "runId = ?1 and spanKey = ?2 and seq = ?3", run.id, in.spanKey(), in.seq())
                    .firstResult() != null;
            if (exists) continue;
            AgentSpanEvent e = new AgentSpanEvent();
            e.runId = run.id;
            e.spanKey = in.spanKey();
            e.seq = in.seq();
            e.kind = in.kind() == null ? "CHECK" : in.kind();
            e.status = in.status();
            e.startedAt = parseInstant(in.startedAt(), Instant.now());
            e.finishedAt = parseInstant(in.finishedAt(), null);
            e.message = in.message();
            e.meta = in.meta();
            e.persist();
            inserted++;
        }
        return Map.of("received", events.size(), "inserted", inserted);
    }

    /** Payload ingestion with (run, kind, payload_key) dedupe. */
    @POST
    @Path("/{runKey}/payloads")
    @RolesAllowed("ADMIN")
    @Transactional
    public Response postPayload(@PathParam("runKey") String runKey, PayloadInput body) {
        AgentRun run = runOr404(runKey);
        if (body == null || body.kind() == null || body.kind().isBlank()) {
            throw new BadRequestException("kind is required");
        }
        AgentPayload p = null;
        if (body.payloadKey() != null) {
            p = AgentPayload.find("runId = ?1 and kind = ?2 and payloadKey = ?3",
                    run.id, body.kind(), body.payloadKey()).firstResult();
        }
        boolean created = p == null;
        if (created) {
            p = new AgentPayload();
            p.runId = run.id;
            p.kind = body.kind();
            p.payloadKey = body.payloadKey();
            p.body = body.body();
            p.persist();
        }
        return Response.status(created ? 201 : 200)
                .entity(Map.of("id", p.id, "created", created)).build();
    }

    /** The one late-materialization read: payload bytes on projection. */
    @GET
    @Path("/{runKey}/payloads/{id}")
    @Produces(MediaType.TEXT_PLAIN)
    @RolesAllowed("ADMIN")
    public String payloadBody(@PathParam("runKey") String runKey, @PathParam("id") Long id) {
        AgentRun run = runOr404(runKey);
        AgentPayload p = AgentPayload.findById(id);
        if (p == null || !p.runId.equals(run.id)) throw new NotFoundException("payload not found");
        return p.body == null ? "" : p.body;
    }

    private AgentRun runOr404(String runKey) {
        AgentRun run = AgentRun.findByKey(runKey);
        if (run == null) throw new NotFoundException("run not found");
        return run;
    }

    private static Instant parseInstant(String iso, Instant fallback) {
        if (iso == null || iso.isBlank()) return fallback;
        try {
            return Instant.parse(iso);
        } catch (java.time.format.DateTimeParseException e) {
            throw new BadRequestException("invalid timestamp: " + iso);
        }
    }

    private Map<String, Object> runView(AgentRun r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("runKey", r.runKey);
        m.put("pipeline", r.pipeline);
        m.put("origin", r.origin);
        m.put("status", r.status);
        m.put("startedAt", r.startedAt.toString());
        m.put("finishedAt", r.finishedAt == null ? null : r.finishedAt.toString());
        m.put("summary", r.summary);
        m.put("meta", r.meta);
        return m;
    }

    private Map<String, Object> spanView(AgentSpanEvent e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("spanKey", e.spanKey);
        m.put("seq", e.seq);
        m.put("kind", e.kind);
        m.put("status", e.status);
        m.put("startedAt", e.startedAt.toString());
        m.put("finishedAt", e.finishedAt == null ? null : e.finishedAt.toString());
        m.put("message", e.message);
        m.put("meta", e.meta);
        return m;
    }
}
