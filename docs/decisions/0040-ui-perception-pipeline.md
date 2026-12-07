# ADR-0040: UI perception pipeline — deterministic first, model judgment second

- Status: accepted
- Date: 2026-12-07

## Context

ADR-0037 adopted agentic UI *testing* (Playwright MCP, deterministic
gates). The next capability: agents that perceive the *rendered* UI —
pixels — and run experiment pipelines against the storefront, so visual
regressions (fold cue lost, tap targets shrunk, contrast broken, images
dead) are caught by construction, not by a human noticing.

## Decision Drivers

- The CMS (ADR-0038) makes layout-affecting content a customer variable;
  perception checks are the safety net for edits no developer reviews.
- Literature consensus (research doc `ui-perception-agents.md`): VLM
  perception is powerful but non-deterministic and adversarially fragile
  (ScreenSpot-Pro, distractor-injection results) — it may measure, never
  gate alone.
- Everything computable must be computed (WCAG 2.2 metrics are pure
  functions of rendered styles).

## Considered Options

1. **Deterministic perception core + pluggable VLM stage** (chosen):
   puppeteer capture → WCAG/geometry/vitals measurement → baseline
   comparison; VLM rubric scoring wired later behind the same report
   format.
2. **Adopt a visual-regression SaaS** (Percy/Chromatic): pixel-diff only,
   no doctrine-aware metrics (peek px, tap targets), per-seat cost,
   screenshots leave the machine. Rejected for v1; re-evaluate if
   cross-page diff coverage becomes the bottleneck.
3. **VLM-judge-first pipeline** (UXAgent-style panels): research-grade,
   non-deterministic, needs a vision endpoint we don't yet have on our
   keys. Deferred as stage 4, with the trigger written down.

## Decision

Option 1. `scripts/ui-perception/audit.mjs` runs capture → measure →
compare against a committed `baseline.json`; regressions beyond
tolerance exit 1. `--update-baseline` rewrites the contract and lands
only via human commit. Stage-4 (VLM rubric, Prism-UX multi-judge
pattern) is documented in the research doc with its activation trigger.

## Consequences

- Every future UI change has a perceptual contract to satisfy; the CMS
  edits get a safety net that runs without a developer reading CSS.
- Baselines are per-origin artifacts of the built bundle — they must be
  regenerated deliberately (like migrations, never silently).
- The pipeline reuses the existing puppeteer-core + system-chromium
  stack; no new dependencies.
