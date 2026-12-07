# Epistemic map — every component through six lenses

Date: 2026-12-07. Scope: the feldnstein platform (storefront, CMS, backend,
infrastructure, testing harness) and the research tooling built around it
(PaperCoder/TRAP pipeline). Method: for each component, name the
**principle** (normative rule), **law** (named, repeatedly-validated
regularity), **experiment** (controlled empirical result), **experience**
(practitioner knowledge with a name attached), **observation** (what we
measured ourselves, with numbers), and **generalization** (the rule we
derived and wrote into doctrine/ADRs).

The six lenses are ordered by the strength of their warrant, mirroring the
evidence hierarchies used in medicine (OCEBM, 2011) and software
engineering (Dybå, Kitchenham & Sjøberg, "Evidence-Based Software
Engineering," ICSE 2005): controlled experiment > replicated field
observation > named practitioner experience > single observation >
authority or taste. Our AGENTS.md doctrine §3.8 ("evidence over intuition")
is the project-local enforcement of that hierarchy.

---

## 1. Viewport & hero height system

- **Principle:** the first screen must promise the second (progressive
  disclosure; the "false floor" anti-pattern — a page that looks complete
  at the fold suppresses scrolling).
- **Law:** Fitts's law (Fitts, 1954) — the scroll gesture and any peeking
  element are motor targets; a 0px peek is a missing affordance, not a
  small one. Miller's 7±2 (Miller, 1956) bounds the hero's simultaneous
  chunks (label, headline, subcopy, two CTAs — deliberately five).
- **Experiment:** NN/g scroll-and-attention studies (Nielsen & Pernice,
  2010; updated 2015) — attention is highest at the top but users scroll
  when the fold shows continuation cues; Chartbeat's 2013 field data
  (arguably the largest observation set: 2 billion visits) — 66% of
  attention lands below the fold *when a cue exists*.
- **Experience:** Jeremy Keith, *Resilient Web Design* (2015) — viewport
  units are promises the content must be able to keep on any device.
- **Observation (ours, 2026-12-05/06):** hero content stack measured at
  749px against a 764px `svh` floor with `lg:py-36` — 15px headroom, one
  CMS headline away from killing the peek. After `lg:py-24`: 111px
  headroom, ticker peek 50px @1440×900, 41px @375×812 — verified live on
  both origins with a puppeteer probe.
- **Generalization:** the headroom rule (ADR-0031 lineage): *design the
  fold against the largest plausible content, not the current content* —
  because the CMS (ADR-0038) makes content length a customer variable.

## 2. Logo-only collection rail

- **Principle:** recognition over recall (Nielsen heuristic #6, 1994).
- **Law:** picture superiority effect — images are remembered better than
  words (Paivio's dual-coding theory, 1971; Standing, 1973, showed ~90%
  recognition for 2,560 images; Brady et al., 2008, extended to ~10,000
  with 83%). Treisman's pre-attentive processing (Treisman & Gelade, 1980):
  shape/color register before reading begins.
- **Experiment:** the standing/Haber visual-memory line of work above is
  the controlled base; NN/g's eye-tracking on icon-only navigation warns
  of the failure mode (unfamiliar icons fail) — mitigated here because the
  marks are the product labels the customer already holds in hand.
- **Experience:** client directive ("people can understand by seeing
  logos") — domain expertise that the label-logos are the recognition
  anchor; recorded as such in ADR-0031.
- **Observation:** rendered rail verified screenshot-level (five marks,
  active underline, zero text); smoke suite's 37 checks unchanged because
  identity moved to `aria-label` + `data-testid`, not visible text.
- **Generalization:** removing a redundant channel is safe exactly when
  identity survives in the accessible tree — *visual minimalism must never
  delete the semantic layer* (WCAG 4.1.2).

## 3. CMS: customer-editable content blocks

(Full treatment: `customer-editable-content-research.md`. Condensed:)

- **Principle:** separation of content from presentation (Goldfarb, ISO
  8879 SGML, 1986).
- **Law:** Conway's law (Conway, 1968) — a single-editor business gets a
  single-block-store CMS, not an editorial-workflow product; the tool
  mirrors the org.
- **Experiment:** MACH Alliance 2025 survey (n=561): 87% increased
  API-first/headless share, 93% ROI met — field-scale evidence for the
  pattern; Shopify sections-everywhere (2021) as deployed proof at
  merchant scale.
- **Experience:** McGrane "chunks, not blobs" (2012); COPE (Jacobson/NPR,
  2011); Frost, *Atomic Design* (2016).
- **Observation:** copy changes went from build+deploy (~10 min) to ≤60s
  (the cache TTL); round-trip proven on production (PUT → render →
  restore, 2026-12-06).
- **Generalization:** ADR-0038 — typed editors first (Shingo's poka-yoke,
  1986), freeform JSON last and labelled; per-field fallback (the CSS
  cascade, Lie & Bos 1996, as the mental model); English-only overrides
  protecting the hand-written Telugu layer (ADR-0029).

## 4. Derived values: computed where charged

- **Principle:** single source of truth; DRY (Hunt & Thomas, 1999).
- **Law:** Codd's update anomaly (Codd, 1970) — every duplicated derivable
  fact is a future inconsistency; we found the subscription discount in
  three places, one of them un-compilable prose.
- **Experiment:** Baymard Institute checkout research (2014–2026
  roundups): ~18% of abandoning shoppers cite unexpected costs —
  inconsistent displayed math is a measured revenue leak.
- **Experience:** Stripe's "display what you charge, from the object that
  charges it"; Amazon Subscribe & Save reads its offer entity, not page
  copy.
- **Observation:** `CustomerOrder.SUBSCRIBE_DISCOUNT_RATE` →
  `GET /site/config` → storefront; the 404-fallback path was exercised in
  production before the backend deploy (non-fatal by design), then 200
  with `{"subscribeDiscountPct":10}` after.
- **Generalization:** ADR-0038 rule 6 — content blocks carry prose, never
  business numbers; new UI numbers must name their backend field in review.

## 5. Money & tax math

- **Principle:** never binary floating point for currency (Goldberg,
  "What Every Computer Scientist Should Know About Floating-Point
  Arithmetic," ACM Computing Surveys, 1991).
- **Law:** — (this is a correctness domain, not a statistical one).
- **Experiment:** backend unit suite green on the discount path:
  `discount = subtotal × rate` HALF_UP 2dp, then GST scaled
  `gst × (sub−disc)/sub` — tax computed on the price actually charged,
  which is also the legal rule (CGST Act 2017 §15: tax on transaction
  value/consideration).
- **Experience:** every payments practitioner (Stripe docs; Fowler's
  *Patterns of Enterprise Application Architecture*, Money pattern, 2002).
- **Observation:** order-level `discountTotal` rides the checkout payload;
  the receipt renders the server's number, never a recomputation.
- **Generalization:** estimates may be client-side (PDP preview) but are
  labelled as previews; the charge object is the only receipt.

## 6. Backend architecture (Quarkus monolith + PostgreSQL + Flyway)

- **Principle:** Gall's law (Gall, *Systemantics*, 1975) — a working
  complex system evolves from a working simple one; the monolith is the
  working simple system.
- **Law:** Conway (1968) again — one team, one deployable; Brooks (1975)
  — coordination costs scale worse than headcount, so don't buy a
  distributed system's coordination cost before the load demands it.
  Amdahl (1967) disciplines optimization: we optimized the measured
  dominant terms (icon font 4MB→21KB via ligature subset; image payloads)
  not fashionable ones. CAP (Brewer, 2000): a single-node PostgreSQL is
  trivially CP; we did not buy availability we don't need.
- **Experiment:** MACH/Gartner data (§3) validates API-first *without*
  mandating microservices; our re-evaluation trigger (editorial workflow,
  multi-channel) is written down, not vibes.
- **Experience:** Fowler, "Monolith First" (2015); Kelsey Hightower's
  "boring technology" advocacy; Dan McKinley's "Choose Boring Technology"
  (2015) — innovation tokens spent only where they differentiate (the
  gaanugu domain model), not on infrastructure.
- **Observation:** Flyway V1–V25 applied cleanly through every deploy;
  boot-to-health ~20s on a 1GB droplet; nightly pg_dump cron in place.
- **Generalization:** in-house until a named trigger fires (recorded in
  the research doc §9); migrations are immutable once applied (doctrine).

## 7. Caching & propagation

- **Principle:** bounded staleness over coordination (BASE over ACID for
  read-mostly content; Pritchett, "BASE," 2008).
- **Law:** — ; but Little's law (1961) underwrites why 60s TTL × low
  write rate = negligible origin load.
- **Experiment/standard:** RFC 5861 (Nottingham, 2010)
  `stale-while-revalidate`; RFC 9111 (2022). Practitioner: Next.js ISR
  popularized the same contract for merchant content.
- **Observation:** content edits propagate in ≤61s (measured during the
  round-trip test); reads never block on the DB.
- **Generalization:** every public read endpoint carries the same
  `max-age=60, stale-while-revalidate=300` contract — one caching rule,
  learned once.

## 8. Security & access

- **Principle:** least privilege (Saltzer & Schroeder, 1975); complete
  mediation (same paper) — every `/g/*` write passes the RBAC check, no
  trusted paths.
- **Law:** Kerckhoffs's principle (1883) — the system is public, only
  keys are secret; hence CORS allow-lists, gate credentials, and the
  `.gitignore`d token file rather than obscurity.
- **Experiment:** Clark & Wilson (1987) — commercial integrity via
  controlled write interfaces + audit; our content rows carry
  updated_by/at for exactly this reason.
- **Observation:** admin gate verified 401 unauthenticated / 200 with
  credentials after every deploy; CORS 403 for non-allow-listed origins
  (caught when a probe on port 4199 failed and 4174 passed — the
  allow-list doing its job, recorded as a testing gotcha).
- **Generalization:** public reads, gated writes, attributed changes —
  applied identically to commerce, content, and media.

## 9. Testing & verification doctrine

- **Principle:** Popper's falsifiability (1959) — a claim ships only with
  the experiment that could have refuted it; "verification before
  completion" is the project rule.
- **Law:** Goodhart's law (1975) — when a measure becomes a target it
  ceases to be a good measure; hence smoke checks assert *user-visible
  outcomes* (badge counts, rendered prices), not implementation details
  that can be gamed.
- **Experiment:** the harness itself: 37 deterministic checks, run
  against the real backend before every ship; twice this session it
  caught what compilation could not (CORS origin, fallback behavior).
- **Experience:** Beck, TDD (2002); Google's test pyramid practice
  (Sadowski et al., "Developer Testing in the IDE," ICSE 2018).
- **Observation:** every "done" claim in this project carries command
  output; the one time a probe lied (hidden tab-bar matched as ceiling),
  the fix was to make the probe honest, not to re-run until green.
- **Generalization:** ADR-0037 — agentic/LLM-authored tests must pass the
  same deterministic gates as hand-written ones; LLM output is input,
  never verdict (AGENTS.md §6).

## 10. PaperCoder / TRAP pipeline (papers → code)

- **Principle:** generated code is untrusted input until it passes
  deterministic gates (the project's AI doctrine, §6, applied to code
  generation itself).
- **Law:** Hofstadter's law (1981) — "it always takes longer than you
  expect, even when you take into account Hofstadter's law": the pipeline
  survived five distinct failure classes (quota windows, token caps,
  markdown wrappers, cross-file drift, event-loop binding) — each now a
  named, documented gate.
- **Experiment:** PaperCoder's own ICLR'26 evaluation is the controlled
  base for feasibility; our run is the field replication: 22 files, ~11k
  LOC, $7.03, with 17 defects caught *by the gates*, which is the
  strongest evidence the gates earn their cost. Long-context degradation
  ("Lost in the Middle," Liu et al., 2023) predicts the observed 32k
  output-cap truncations on the three largest files.
- **Experience:** the asyncio shared-resource rule (one loop per process
  for module-global locks — Python docs, and every production asyncio
  postmortem) — observed live as a 15-minute deadlock, fixed by running
  both smoke agents in one loop.
- **Observation:** `validate-assets` passing 18/35/6 against the paper's
  cardinalities; template length mean 804.5 vs paper 787±98; five of six
  injection targets still `PLACEHOLDER_*` — the repo's own declared
  calibration gate before any paid run.
- **Generalization:** precedence rule (ADR-0037 amendment): official repo
  > community impl > PaperCoder > skip; and the calibration principle
  below.

## 11. Calibration against reality

- **Principle:** Box's dictum (1976) — "all models are wrong, some are
  useful"; generated assets are models, and the clone DOM is reality.
- **Experiment/observation:** the TRAP smoke test proved the point twice:
  target text absent from SSR HTML (it lives in a JS data chunk), and the
  gocalendar target lives in the July view, not the landing page —
  discovered by network capture, not by reading the paper harder.
- **Experience:** every measurement-instrumentation discipline (physics
  lab practice; observability engineering — Majors, "Observability
  Engineering," 2022): calibrate the instrument before trusting the
  reading.
- **Generalization:** *no paid run before a calibration gate passes* —
  written into the TRAP README by the generator and enforced by us as the
  standing rule for all benchmark work.

## 12. Branch sync & deploy pipeline

- **Principle:** if a step must happen every time, it must happen by
  construction, not by memory (the automation corollary of poka-yoke).
- **Law:** Codd's anomaly again, at the branch level: two refs holding
  "the same code" will diverge exactly once — the time it matters.
- **Observation:** ADR-0039's sync job proved itself within seconds of
  landing (push to main → premium-redesign fast-forwarded automatically).
- **Experience:** "deploy is a button, not a ritual" (Humble & Farley,
  *Continuous Delivery*, 2010).
- **Generalization:** divergence fails loudly; no bot ever merges —
  reconciliation is a human decision (Clark & Wilson's separation of
  duties, applied to git).

## 13. The decision process itself (ADRs + research docs)

- **Principle:** record the reasoning, not just the result — the decision
  is the asset, the code is its projection.
- **Experience:** Nygard, "Documenting Architecture Decisions" (2011) —
  the ADR format this repo enforces with `adr-check.sh` (39 records and
  counting).
- **Law:** none — this is a normative choice, and saying so is part of the
  epistemology: not everything valuable is empirical.
- **Observation:** the records have already paid for themselves — three
  separate sessions resumed mid-task from ADRs + handoff summaries without
  re-deriving context.
- **Generalization:** the six-lens audit you are reading is itself the
  pattern: *every component carries its warrant with it*, so the next
  engineer (human or agent) inherits the reasoning, not just the code.

---

## The meta-rule

Across all thirteen components the same epistemic shape repeats:

1. A **law or experiment** says the phenomenon is real (Fitts, Codd,
   Baymard, MACH survey).
2. A **named practitioner** shows it survives contact with production
   (Frost, McGrane, Keith, Fowler, Stripe).
3. **Our own observation** pins the numbers to this project (749px,
   ≤61s, $7.03, 17 defects, 18/35/6).
4. A **generalization** turns it into doctrine (ADRs, gates, rules) so the
   next decision starts from evidence, not from zero.

That loop — observe, tie to the strongest available warrant, generalize,
record — is the project's working definition of "every decision is an
intelligence-conscious decision."

---

## Till-date verification pass (2026-12-07)

Every load-bearing claim re-checked against the newest available evidence.
Verdicts: **confirmed** (newer data agrees), **strengthened** (newer data is
more decisive than what we cited), **corrected** (we had it wrong or stale).

| § | Claim | Verdict | Till-date evidence |
|---|---|---|---|
| 1 | Fold attention needs a continuation cue | **confirmed** | NN/g eyetracking update (via abovethefold.fyi, 2025): 57% of viewing time above the fold, down from 80% in 2010; 74% within the first two screenfuls; 66–70% scroll past the fold *when a continuation cue exists* (UXLens, Jan 2025). Our ticker-peek is precisely that cue — the finding validates the mechanism, not just the layout. |
| 4 | Unexpected costs drive abandonment | **corrected (understated)** | Baymard meta-analysis, 2026 update (50 studies, 4,000+ sites): average abandonment **70.22%** (mobile ~80%); **47–48% of abandoners** cite unexpected extra costs as the reason — roughly 2.6× the share our §4 quoted. The $260B recoverable-via-checkout-UX estimate stands. The derived-values rule is *more* load-bearing than we wrote. |
| 10 | Generated code needs deterministic gates | **strengthened** | "Beyond Functional Correctness: Exploring Hallucinations in LLM-Generated Code" (2025/26): five-mode failure taxonomy — nonexistent-API usage, runtime integration failures, constraint violations — maps one-to-one onto the cross-file drift classes we hit. iMerit's 2026 structured-output benchmark: hallucinated keys drop to 0.5% *only when a post-hoc validator gates the output* — the controlled result behind our "LLM output is input, never verdict" rule. |
| 6 | Monolith-first is right at our scale | **strengthened** | The 2025–26 industry correction is now quantified: ~42% of organizations that adopted microservices are consolidating back toward (modular) monoliths (ByteIota 2026 survey, widely reported); Amazon Prime Video's consolidation case (~90% infra cost reduction) remains the canonical controlled example; Shopify runs 30TB/min on a modular monolith. Gall's law, field-replicated at industry scale. |
| 3 | API-first/headless content pattern | **confirmed** | MACH Alliance 2025 (n=561) figures already cited; 2026 follow-on reporting (92% deploying or adopting composable) keeps the direction. No change to the build-vs-buy trigger. |
| 10 | Long-context degradation predicts truncation | **confirmed** | 2025–26 structured-generation literature continues to document output-length-bound failures on the largest artifacts; our three 32k-cap truncations are the expected tail, and the regeneration-with-budget fix (compactness contract) matches the recommended mitigation. |

**Corrections applied to the record:** §4's "~18% of abandoning shoppers"
is superseded by Baymard's 2026 figure (47–48% of abandoners cite
unexpected costs; 70.22% average abandonment). The original text is left
in place per the never-rewrite-history rule; this section is the
correction of record.

**Net assessment (2026-12-07):** no component's warrant weakened; two
strengthened (gates for generated code, monolith-first), one number
corrected upward in our favor (the cost of displayed-math drift).
