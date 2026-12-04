# 0036. Backend on a DigitalOcean Droplet with in-droplet PostgreSQL (interim)

- Status: accepted

## Context

The managed backend (Render free tier) is suspended/unresponsive — zero
bytes on the wire across multiple probes, deploys do not wake it — leaving
both storefront origins (Pages, DO App Platform) on the static fallback:
no cart, checkout, subscriptions, reviews, or live stock. The owner asked
for a backend Droplet with the database inside the same Droplet "for the
time being, until we finish all the end-to-end perspective and flows" —
i.e. an explicitly INTERIM topology to unblock end-to-end work, not the
final production architecture.

## Decision Drivers

- Unblock end-to-end flows now (one-way urgency, two-way technical door:
  the DB is behind env vars, so moving to managed Postgres later is a
  config change, not a rewrite).
- Client's DO account, single bill, BLR region next to the users and the
  frontend app (ADR-0034).
- Browsers block HTTPS→HTTP mixed content: the API needs TLS. No DNS
  control is assumed, so a `sslip.io` hostname (`<ip>.sslip.io`) gives a
  real Let's Encrypt cert via Caddy with zero DNS work.

## Considered Options

1. **Droplet + Postgres in-droplet + Caddy TLS (sslip.io)** — one $12/mo
   `s-1vcpu-2gb` (JVM + PG need 2GB; 1GB would swap), everything
   API/SSH-provisionable today. Chosen.
2. DO Managed Postgres ($15/mo) + App Platform backend — the "proper"
   target topology, but doubles cost and the owner explicitly deferred it
   until flows are finished.
3. Resume Render — out of our control (dashboard-only), already failed
   silently once; not a foundation to build on.
4. Spaces/App-Platform-only hacks (serverless functions etc.) — Quarkus
   needs a JVM host; rejected.

## Decision

- Droplet `feldnstein-backend` (blr1, `s-1vcpu-2gb`, Ubuntu 24.04), SSH via
  the `feldnstein_pipeline` key uploaded to the account.
- PostgreSQL 16 in-droplet, DB `feldnstein`, app user; Flyway owns the
  schema at boot (V1–V25, unchanged); `DB_JDBC_URL` overrides the prod
  default's `sslmode=require` (localhost, no PG SSL).
- Quarkus jar (`mvn package`) deployed to `/opt/feldnstein`, systemd unit,
  env: DB_* + `MEDIA_STORAGE_TYPE=disk` (no object storage yet).
- Caddy reverse proxy `https://<ip>.sslip.io` → `localhost:8080` with
  automatic Let's Encrypt; ufw allows 22/80/443 only (8080 stays local).
- Backend CORS origins gain the DO storefront origin (code change).
- Frontend `VITE_SITE_API` repoints: DO app spec env + GitHub repo variable
  (Pages rebuild). Render stays configured nowhere; its image pipeline is
  untouched but no longer referenced by either storefront.

## Consequences

- Interim risks ACCEPTED and recorded: single point of failure, no managed
  backups (a nightly `pg_dump` cron to a tarball on-disk is included;
  off-box backup is a follow-up), demo-grade embedded-realm auth
  (ADR-0005) now internet-reachable — acceptable only because no real
  customer data exists yet; MUST be revisited before launch (superseding
  record required).
- sslip.io ties the API hostname to the droplet IP — resizing/rebuilding
  the droplet means a new IP, new hostname, and a frontend env update.
  Acceptable for interim; a real domain is the launch gate.
- Migration path preserved: DB_* env vars are the only coupling to
  in-droplet Postgres.

## Amendment — 2026-12-04 (admin console on the same origin)

The RBAC admin SPA (`platform-admin/`) is deployed to the droplet at
`https://168.144.181.10.sslip.io/admin` — built with `VITE_BASE=/admin/`
and NO `VITE_API_BASE`, so its root-relative API calls are same-origin
through the same Caddy host: no CORS change, no second hostname, no extra
cost. Caddy routes `/admin*` to a gated static file server (everything else
proxies to Quarkus). Because the console is internet-reachable while the
backend still runs the demo Basic realm (ADR-0005), the admin path sits
behind an ADDITIONAL Caddy `basic_auth` gate (bcrypt; credentials in the
git-ignored `/access_token` file) — defense in depth until real auth lands.
Verified headless: 401 without gate credentials, SPA boots with them, demo
login (admin/admin123) reaches the full nav (Dashboard, Stock, Batches,
Warehouses, Ledger, Procurement, Orders, QC). Admin redeploys are manual
(build + scp) until CI is wired.
