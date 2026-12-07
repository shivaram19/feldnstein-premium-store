# ADR-0039: main ↔ premium-redesign kept in sync by CI, not by convention

- Status: accepted
- Date: 2026-12-07

## Context

Two branches carry the same code: `main` (where work is pushed) and
`premium-redesign` (repo default branch; the DO App Platform source — "the
eyes of the website"). Until now the double-push was a manual convention
("push = both branches"), which is exactly the kind of duplicated,
remember-to-do-it step that Codd's update-anomaly argument (research doc
§10) and DRY say will eventually be missed, leaving the deployed face
behind the code.

## Decision Drivers

- The deployed face must never lag the code (client-visible correctness).
- Enforcement must be structural, not a remembered convention.
- No silent merges: divergence is a human decision, not a bot decision.

## Considered Options

1. **CI fast-forward job** (chosen) — tiny, ff-only, fails loudly on
   divergence.
2. **Delete one branch, deploy from main** — cleanest long-term, but the
   DO App Platform source and open PRs reference premium-redesign;
   deferred, not rejected.
3. **Keep the manual double-push** — the status quo this record retires;
   already produced one drift risk per push.

## Decision

`.github/workflows/branch-sync.yml`: on every push to either branch,
fast-forward the sibling (`git push origin <pushed>:<sibling>` — plain push
is fast-forward-only). Divergence makes the job fail loudly rather than
merge silently; the fix is then a deliberate human rebase/merge.

## Consequences

- A single `git push origin main` now propagates everywhere; the deploy
  workflow already triggers on both branches, and GITHUB_TOKEN pushes do
  not re-trigger workflows, so there is no recursion.
- DO App Platform still needs `doctl apps create-deployment` (no push
  webhook on the generic-git source) — unchanged.
- If the sync job fails, treat it as a stop-the-line event: the deployed
  face and main have diverged and a human must reconcile.
