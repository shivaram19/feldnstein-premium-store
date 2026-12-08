# 0045. Yield-Table Interactivity and Desktop Fold-Fit Section Rhythm

- Status: accepted

## Context

Two related asks from the owner, observed on the live site: (1) the static
yield table reads as a wall of numbers — nothing invites the eye to compare;
(2) the hero + collection + yield run fits a desktop viewport exactly and
"feels right", and the owner wants that one-screen-per-section rhythm
generalized so a visitor absorbs each section as a complete picture without
chasing content up and down the page. Conversion convenience is the stated
business goal.

## Decision Drivers

- Numbers must be comparable at a glance — the table's job is to justify the
  price premium, and mental arithmetic between cells loses readers.
- Every interactive addition must survive touch (no hover-only information).
- Viewport fitting must not hide, clip, or hijack scrolling — content taller
  than a screen still scrolls normally.

## Considered Options

1. Table: inline proportional bar meters in every numeric cell, row hover
   highlight, column cross-highlight on header hover, and a computed
   midpoint-delta chip ("≈ +48% seed vs refined") in the gaanuga column —
   full desktop interactivity with all information also present statically
   for touch.
2. Table: sortable columns / expandable detail rows — more features, but
   with 7 fixed rows sorting solves a problem nobody has (no evidence of
   "which oil yields most" queries); YAGNI.
3. Rhythm: per-section `min-height` at lg only, reusing the hero's existing
   `calc(100svh - 5rem)` grammar (5rem = desktop header); sections become
   flex columns with `justify-content: center` so short sections center
   instead of top-aligning into dead space. Mobile keeps natural scrolling.
4. Rhythm: full-page CSS scroll-snapping — rejected: snapping overrides the
   user's scroll control (Baymard/NN/g guidance against scroll hijacking;
   snap points also break two-finger-trackpad fine positioning).
N. Do nothing — the table stays inert and sections stay top-aligned with
   unbalanced dead space below short ones.

## Decision

Option 1 for the table; option 3 for the rhythm.

Table evidence: Cleveland & McGill (1984) ranked length/position among the
most accurately judged visual encodings — proportional bars let viewers
compare seed requirements without reading every number. NN/g data-table
guidance recommends hover states to prevent row-tracking errors across wide
rows. The delta chip is computed arithmetic (midpoints, not copywriting),
consistent with the project's math-backed automation ethos; it is always
visible, so nothing is hover-only.

Rhythm evidence: Nielsen (2010, "Scrolling and Attention") measured ~80% of
viewing time above the fold — but the same body of NN/g research warns
against cramming or clipping, so this ADR adopts *centering within* a
viewport, never *constraining to* it: `min-height`, not `height`, which is
overflow-safe by construction (a min-height box grows with its content, so
`justify-content: center` can never clip). Applied only ≥1024px: on phones,
natural scroll is the established, less error-prone pattern.

Options and evidence assembled with AI assistance; the named human owner
remains accountable. Principle carrying most weight: evidence over
intuition (first-principles §3.8) — both changes get measurable hypotheses
(impact map below) rather than aesthetic claims.

## Consequences

- Easier: each home section presents as one complete picture on desktop;
  the yield argument is visible pre-attentively (bar lengths), not just
  verbally.
- Harder: sections whose content later grows past one viewport will simply
  scroll (no breakage, but the "perfect fold" effect thins — accept; forcing
  content to shrink would violate the min-height-not-height rule).
- Out of scope: PDP/cart/checkout viewport fitting (those are task flows,
  not showcase sections — compressing them hurts task completion, Baymard).
- Impact hypothesis (docs/outcomes/client-impact.md discipline): leading
  indicator — section engagement depth (scroll-through per section); lagging
  indicator — add-to-cart rate and WhatsApp price-objection volume. Reopen
  this ADR if the fold-fit rhythm measurably *reduces* engagement depth.
- Measured at 1280×1080 (budget = viewport − 80px header): collection, yield,
  subscription, testimonials, creed land at exactly 1000px; process 1041px
  (4% over) and matrix 1021px (2% over) — dense content kept its legibility
  instead of being squeezed. At any viewport height ≥1200px all seven fit
  exactly. Recorded 2026-12-08 with a geometry probe on the built bundle.
- Two-way door: both changes are presentational classes; reverting is a
  class removal.
