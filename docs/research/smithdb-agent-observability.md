# SmithDB (LangChain) — paper lineage and what transfers to our stack

Date: 2026-12-07
Source: [Introducing SmithDB — LangChain blog](https://www.langchain.com/blog/introducing-smithdb)

## What SmithDB is

LangSmith's replacement data layer for agent observability, written in Rust.
Architecture: object storage for durable trace data + a small Postgres
metastore for segment metadata + stateless ingestion/query/compaction
services. Internally an LSM-tree over object storage, query engine built on
Apache DataFusion, file format on Vortex. Claimed latencies: trace-tree load
P50 92 ms, single-run load P50 71 ms, runs filtering P50 82 ms, ingestion P50
630 ms, full-text search P50 400 ms. 100% of US-cloud ingestion and tracing
UI traffic already on it (as of the post).

The seven design ideas in the post, each mapped to its research antecedent:

| SmithDB idea | Antecedent (paper / system) |
|---|---|
| LSM over object storage; immutable sorted segments + compaction | O'Neil et al., *The Log-Structured Merge-Tree*, Acta Informatica 1996; BigTable (OSDI 2006), LevelDB/RocksDB lineage |
| Query engine: DataFusion + Arrow in-memory | Apache DataFusion (Arrow-native Rust engine); precedent: Datadog's [Distributed DataFusion for observability](https://www.datadoghq.com/blog/engineering/distributed-datafusion/) (Oct 2026) |
| File format: Vortex (columnar, scans + random access) | Vortex — Arrow-native columnar format, Linux Foundation sub-project; positioning vs Parquet per [G-Research](https://www.gresearch.com/news/vortex-an-extensible-columnar-format-for-scans-and-random-access/) |
| Cluster manager / sticky routing by keyspace slices | Slicer: Adya et al., *Auto-Sharding for Datacenter Applications*, OSDI 2016 ([morning-paper summary](https://blog.acolyer.org/2016/12/02/slicer-auto-sharding-for-datacenter-applications/)); Databricks' [Dicer, open-sourced Jan 2026](https://www.databricks.com/blog/open-sourcing-dicer-databricks-auto-sharder); ancestor: consistent hashing, Karger et al. 1997 |
| Late materialization of large payloads | Abadi, Myers, DeWitt, Madden, *Materialization Strategies in a Column-Oriented DBMS*, ICDE 2007 ([PDF](https://www.cs.umd.edu/~abadi/papers/abadiicde2007.pdf)); C-Store, VLDB 2005 |
| Run = event sequence, not immutable row (start/end arrive apart) | OpenTelemetry span/event model; event-sourcing lineage (append-only logs as truth) |
| Deletes via vectors on immutable files, applied at compaction | Delta Lake deletion vectors, Armbrust et al., VLDB 2020 |
| Time-tiered compaction (recent = small files, old = collapsed) | Cassandra Time-Window Compaction Strategy; RocksDB universal compaction |
| Top-K progressive query ("read newest bounded slice, stop early") | Rank-aware query processing; stops once correctness allows — LIMIT pushdown over sorted segments |
| Inverted index chunked for object storage (term dict, postings, positions separated; row-group min/max pruning) | Classical IR inverted index (Manning et al.); LSM-ified secondaries (LevelDB/BigTable); Parquet row-group statistics pruning |

## What is actually new vs. repackaged

Honestly assessed: the *combination* is the contribution. Individual techniques
are 20–30 years old (LSM 1996, late materialization 2007, Slicer 2016). The
agent-native parts that are genuinely recent:

1. **Multi-event runs** — a run is an event stream reconciled at query time,
   not a row. Most OLAP/observability stores assume a span is written once.
2. **Tiered freshness read path** — planner reads leading-edge segments from
   the ingestion node's local SSD (fresh) and older segments from object
   storage (durable): a two-tier buffer hierarchy across service boundaries.
3. **Sticky-by-data routing as a cache primitive** — Slicer-style slices used
   not just for load but to co-locate repeated queries with warm caches.

## Scale honesty — what transfers to feldnstein

Our agent workloads today: the UI-perception audit (~45 checks × 6 surfaces ×
2 viewports per run, a few runs/day), the TRAP red-team harness (paper2code
evaluations, occasional runs), marketing LLM gateways (rare), and eventually
the stage-4 VLM judge. Total event volume is orders of magnitude below even
one Clay customer. **Building a SmithDB would be presumptive engineering**
(first-principles §3.2, YAGNI). What transfers are the *invariants*, not the
distributed machinery:

1. **Run-as-event-sequence**: our audit already emits structured per-check
   results incrementally; store each check as an event row, not one big JSON
   blob written at the end. Kills the "partial run lost on crash" hole and
   gives per-check latency/cost aggregates for free.
2. **Late materialization**: large payloads (DOM snapshots, screenshots,
   prompt/response bodies) go in a separate `agent_payload` table keyed by
   hash; run/spans carry pointers. List/filter queries never touch megabytes.
   This is exactly Abadi ICDE 2007 applied to a row store: project late.
3. **Deletion/retention vectors**: don't rewrite rows on TTL; a `retention`
   horizon per run + nightly delete of expired payloads only (screenshots die
   first, structured results live longer). Postgres `DELETE` on a narrow
   payload table is our "compaction."
4. **Top-K progressive reads**: audit dashboard queries are all "latest N
   runs per surface" — an index on `(surface, started_at desc)` with a LIMIT
   is the whole trick; no sort-everything needed.
5. **JSON filtering + FTS**: JSONB GIN indexes = the "JSON key-path
   filtering"; `tsvector`/`pg_trgm` = the "full-text over payloads" — both
   ship in Postgres 16 (already on the droplet). Chunked-inverted-index
   engineering only matters at object-storage scale.
6. **Postgres as the metastore** — SmithDB itself keeps a "small Postgres
   metastore"; our entire need fits *inside* that analogy.

## Implementation path (when approved — needs ADR-0042)

**Tier 0 — agent observability in the existing Postgres (fits current scale).**
- `agent_run(id, pipeline, origin, started_at, finished_at, status, meta jsonb)`
- `agent_span_event(id, run_id, span_key, seq, kind, started_at, finished_at,
  status, meta jsonb)` — event-per-span-update; reconstructed by `(run_id,
  span_key, seq)` merge at read time.
- `agent_payload(id/hash, run_id, kind, bytes, created_at)` — DOM
  snapshots, screenshots, prompt bodies; fetched only on projection.
- GIN on `meta`, trigram/tsvector on payload text, btree on
  `(pipeline, started_at desc)` for top-K.
- Nightly retention job (payloads 30 d, spans 90 d, run headers 1 y).

**Tier 1 — harness/audit integration**: `audit.mjs` and TRAP write run/event
rows through a small `POST /g/agent-runs` ingestion endpoint (batch insert,
mirrors SmithDB's ingestion service at droplet scale). Admin console gets an
"Agent Runs" screen (trace-tree load = run + merged spans; the PDP's existing
detail-view patterns cover the UI).

**Tier 2 — only if evidence demands it** (rule: a measured query or storage
pain point, not anticipation): export cold spans to Parquet files + query
with DuckDB (embedded, zero new infrastructure — the poor man's
DataFusion/Vortex), or move payloads to object storage (the droplet's disk is
the object store at our scale).

## Verdict

SmithDB validates the *shape* of the problem (agents generate long, nested,
late-completing traces needing tree-aware, JSON, FTS, and top-K queries) and
confirms our Tier-0 choices are the same ones LangChain kept in its own
metastore. We adopt the invariants now; we do not build the distributed
system until measurement says so.
