# 0034. Frontend hosting on DigitalOcean App Platform (alongside GitHub Pages)

- Status: accepted

## Context

The storefront frontend deploys to GitHub Pages from the `premium-redesign`
branch (ADR-0012 lineage). The owner asked for the frontend on DigitalOcean,
where the account is active (`doctl` authenticated). Constraints:

- The app is a Vite static build with **hash-based routing** (`#product/…`,
  ADR-0024) — no server-side rewrites needed, any static host works.
- The build must bake `VITE_SITE_API` (currently the Render backend,
  `https://feldnstein-platform-backend.onrender.com`) and default
  `VITE_BASE=/` (root path, unlike the Pages subpath build).
- The Render backend is currently suspended/unresponsive — hosting move does
  not fix that; it is tracked separately.

## Decision Drivers

- Two-way door: adding a second host is reversible; DNS cutover (if ever)
  would be the one-way part and is NOT decided here.
- Git-connected deploys preserve the push-to-ship workflow the owner uses.
- Audience is India-first → closest App Platform region (Bangalore, `blr`).

## Considered Options

1. **DO App Platform static site, Git-connected** — build runs on DO from the
   repo, auto-deploys on push, CDN included, free static-site tier. Chosen.
2. **Spaces + CDN** — manual `dist` upload (s3cmd/doctl), no build pipeline;
   fine as an artifact bucket, worse as a deploy workflow.
3. **Droplet + nginx** — a server to patch for a static bundle; rejected
   (YAGNI, ops burden).

## Decision

Create an App Platform app `feldnstein-storefront` from
`github.com/shivaram19/feldnstein-premium-store`, branch `premium-redesign`
(same deploy branch as Pages), static-site component rooted at
`feldnstein-react/` with build `npm ci && npm run build`, output `dist`,
env `VITE_SITE_API=https://feldnstein-platform-backend.onrender.com`,
region `blr`. GitHub Pages stays live as the fallback origin during the
transition; no DNS changes in this record.

## Consequences

- Two public origins serve the storefront (Pages + DO); they build the same
  commit from the same branch, so drift risk is limited to deploy lag.
- The DO build does NOT set `VITE_BASE`, so the bundle is root-relative —
  the two origins are NOT byte-identical builds (Pages bakes
  `/feldnstein-premium-store/`). Acceptable: each origin is self-consistent.
- Backend suspension on Render still gates all dynamic features on BOTH
  origins until resumed or migrated.

- AI involvement: options enumeration and spec authored with AI assistance;
  human owner approved the hosting move.

## Amendment — 2026-12-04 (client account, generic git source)

Execution moved to the CLIENT's DigitalOcean account (`contact@feldnstein.com`;
API token in git-ignored `/access_token`, never committed). Two findings
changed the mechanics, not the decision:

1. **GitHub OAuth is not connected on the client account** ("GitHub user not
   authenticated" on `github:` source) and connecting it is a browser flow on
   the client's login. The repo is PUBLIC, so the static site uses a generic
   `git` source (`repo_clone_url`) instead — no OAuth needed, still the free
   static-site tier.
2. Generic git sources get **no push webhook** — `deploy_on_push` is
   unavailable. Deploys are triggered via API
   (`doctl apps create-deployment <app-id>`) after pushing; wiring that into
   CI is a follow-up once the token's CI home is decided.

Also provisioned as fallback: DOCR registry `feldnstein` (blr1) in case a
container path is ever needed. Spaces was attempted and abandoned — bucket
creation is control-panel-only on this account (S3 key grants can list but
not create), and it costs $5/mo vs the free static tier.
