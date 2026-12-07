# 0042. Agent observability store (SmithDB invariants, Postgres-first)

- Status: accepted

## Context

The agent workloads we run — the UI-perception audit (~45 checks × 6
surfaces × 2 viewports per run), the TRAP red-team harness, marketing LLM
gateways, and eventually a stage-4 VLM judge — currently leave their
structured results in local JSON artifacts that die with the CI run or the
laptop. There is no run history, no per-check latency trends, no way to ask
"when did surface X start failing" without re-running everything.

LangChain's SmithDB post (2026-12-07) describes the same problem shape at
Clay/Vanta scale: agent traces are long, nested, arrive in pieces (start and
end events minutes apart), and need tree-aware, JSON, full-text, and top-K
queries. Research doc: `docs/research/smithdb-agent-observability.md` maps
every SmithDB idea to its paper lineage (LSM 1996, late materialization ICDE
2007, Slicer OSDI 2016, Delta deletion vectors VLDB 2020) and concludes our
volume sits *inside* SmithDB's own "small Postgres metastore" analogy.

## Decision Drivers

- Evidence over intuition (first-principles §3.8): no measured query-latency
  or storage pain point exists that would justify distributed machinery.
- YAGNI (§3.2): Tier-2 (Parquet/DuckDB, object storage) ships only on a
  measured trigger, not anticipation.
- The invariants transfer regardless of scale: run-as-event-sequence, late
  materialization of large payloads, retention by age class, top-K latest-N
  reads, JSON + FTS filtering.
- Fit: droplet already runs PostgreSQL 16 (JSONB GIN, pg_trgm, tsvector all
  built in); Quarkus scheduler already runs nightly jobs.

## Considered Options

1. Build an object-storage + LSM-style store (SmithDB-shaped) — matches the
   eventual problem; absurd overkill at our event volume (orders of magnitude
   below one SmithDB customer). Rejected.
2. **Postgres tables with SmithDB's invariants (chosen)** — `agent_run` +
   `agent_span_event` (event-per-update, merged at read) + `agent_payload`
   (large bodies, fetched only on projection); nightly retention job.
3. Elastic/OpenSearch or a tracing SaaS (LangSmith self-host, Jaeger) — new
   infrastructure to own on a single droplet; solves searches we don't yet
   need. Rejected for now; revisitable at Tier 2.
4. Do nothing — keep local JSON artifacts; cost: no history, no trends, no
   before/after evidence for the perception pipeline we already run daily.

## Decision

Chosen option 2. Schema (V27):

- `agent_run(run_key unique, pipeline, origin, status, started_at,
  finished_at, summary JSONB, meta JSONB)` — `run_key` is a client-supplied
  idempotency key so re-posting a run never duplicates.
- `agent_span_event(run_id, span_key, seq, kind, status, started_at,
  finished_at, message, meta JSONB, UNIQUE(run_id, span_key, seq))` — a span
  is an event sequence (SmithDB's multi-event runs); the read path merges by
  taking the highest-seq event per `span_key`.
- `agent_payload(run_id, kind, payload_key, body, created_at)` — screenshots,
  DOM snapshots, prompt bodies; list/detail queries return pointers only;
  bodies fetch on projection (late materialization, Abadi ICDE 2007).
  `payload_key` dedupes client-side re-posts.

Access: ingestion and reads under `/g/agent-runs` (ADMIN role — the audit
script authenticates with the same basic-auth the admin console uses).
Top-K list via `(pipeline, started_at DESC)` btree. JSON columns are stored
as TEXT with Hibernate's `SqlTypes.JSON` runtime mapping so the same
migration runs on H2 dev/test and PostgreSQL prod; GIN jsonb indexes and FTS
are deferred to Tier 2 on a measured query need (recorded so they aren't
forgotten). Retention: nightly scheduler deletes payloads > 30 d, span
events > 90 d, runs > 1 y (age classes die in that order, newest-class data
never rewritten — the "delete vector" idea at single-node scale).

`scripts/ui-perception/audit.mjs` posts run + check events when
`FELDNSTEIN_AGENT_INGEST`/`FELDNSTEIN_AGENT_AUTH` env vars are set;
ingestion failure logs and never fails the audit (the audit's contract is
with the site, not the store).

AI assistance (Kimi) drafted options and code; the named human owner
(Rajneesh) is accountable.

## Consequences

- Admin console gains an "Agent Runs" screen: latest-N run list per pipeline,
  run detail with merged spans and payload viewer.
- Run history gives the perception pipeline before/after evidence for every
  UI change, and per-check trend data for free.
- Two-way door: schema is additive; Tier 2 (cold export to Parquet + DuckDB)
  only appends an export job. Reopen evidence: measured slow query (>1 s
  p95), or payload storage growth > droplet disk headroom.
