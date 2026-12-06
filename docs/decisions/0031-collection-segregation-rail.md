# 0031. Collection segregation rail (icon+label category navigation)

- Status: accepted

## Context

The collection section's category filter is degenerate: `categories` in
`src/data/products.js` contains exactly one entry (`All Oils`), so the
text-pill row renders a single non-choice. The owner pointed at Anveshan's
category rails (icon above label, active underline — "All / Gifting / Ghee /
Oils…" and the per-seed "Groundnut / Mustard / Sunflower…" row) as the
pattern to adopt: **segregation that removes eye work**.

## Decision Drivers

- Every change carries its mechanism and a measurable expectation
  (ADR-0030 doctrine); this one replaces a non-choice with a real decision
  aid, so it must not add Hick-style option load (Hick #19 guard: 5 anchors).
- Icons must be truthful (no-AI, real-product doctrine, §D.4) and
  recognition-first.

## Considered Options

1. **Text pills extended with oil types** — cheap; text-only forces reading
   before recognition, which is the exact eye work the owner wants removed.
2. **Anveshan-style line-icon rail (Material Symbols glyphs per seed)** —
   matches the reference; but no glyph truthfully reads as "coconut" or
   "groundnut", and invented icons read as decoration (banner-blindness
   risk, #32).
3. **Circular product-photo rail (Amazon/Myntra "shop by category" pattern)
   with label beneath and active underline** — recognition over recall at
   maximum: the buyer recognizes the bottle, not a symbol; doubles as a
   second product exposure; fully truthful. Cost: needs the empty `All`
   anchor handled separately (grid glyph).

## Decision

Option 3. The rail filters the carousel (`all` + one anchor per oil) with
the same show/hide display logic the pill filter used. Active state is a
brand-forest underline (Anveshan grammar). Smoke-suite selectors move from
the removed pill row to `data-testid` rail anchors. Principles carrying the
weight: evidence over intuition (§3.8), YAGNI (reuses existing filter
state; no new data model).

## Consequences

- Mechanism: pre-attentive shape/color recognition (Treisman, Feature
  Integration Theory, 1980) locates the target anchor before reading starts;
  dual coding icon+label (Paivio #17); recognition over recall (NN/g);
  chunking 5 anchors within working-memory comfort (Miller #21 read as
  "chunk, don't flood").
- Measurable expectation: rail interaction rate (test-ids `rail-item-*`) vs
  the old single-pill (zero choices); hypothesis: nonzero oil-anchor usage
  within the first session, i.e., the rail becomes a real navigation device
  rather than decoration.
- Two-way door: revert restores the pill row; no schema or API touched.
- The `categories` content entry stays in the data file but is no longer
  rendered; removing it is deferred to a content cleanup pass.

## Extensions (same grammar, new surfaces)

- **Process preparation steps** (2026-11-30): a step segregation rail
  (icon mark + bilingual short label + active underline) above the section;
  on mobile the four step cards become a swipeable snap carousel
  (`step-carousel`) with the rail as its navigator; desktop keeps the
  full 4-column grid (a carousel would only add friction when everything
  fits — NN/g manual-control canon). Rail test-ids `rail-step-1..4`.
- **Comparison table** (PDP): each oil column now leads with the oil's own
  label-logo above its name — segregation at the comparison surface, where
  "which oil is mine?" is decided by recognition across columns.
- **Ticker framing** (2026-11-30): the scrolling trust-strip marquee moved
  from below the collection to between Hero and Collection — it now acts as
  the collection's threshold band (Anveshan welcome-strip pattern: promise
  strip directly above the product grid). Self-contained component, pure
  order change in App.jsx; smoke section-order assertions unaffected.
- **Rail-logo merge fix** (2026-11-30): `normalizeProducts` now carries
  `logo` from the static fallback into the API-merged product. Previously
  the `logo` field only survived when `/site/products` was unreachable —
  with the API up, the rail silently degraded to generic crops (img-02…05).
  Groundnut anchor also switched to a Vecteezy Free-License peanut PNG
  (attribution required — credit comment kept in products.js next to the
  logo field).
- **Client-owned ingredient logos** (2026-12-03): rail/comparison marks now
  use the client's own still-life logo set (`~/Downloads/feldnstein/assets/
  logos/`, JPGs center-cropped to 400px) — groundnut (peanut-in-shell),
  coconut, black-sesame spoon, sunflower. Replaces the Vecteezy PNG (and its
  attribution burden) and the feldnstein.com bottle-shot circles; the
  Vecteezy file and old crops are deleted from `public/`. Three more client
  marks (safflower, mustard, nigella) exist in the source folder for future
  catalog entries — not wired (YAGNI until those oils launch).
- **Logo-only rail** (2026-12-06, client directive): text labels beneath the
  rail icons removed — the client logos are the recognition anchor ("people
  can understand by seeing logos"). Product names move to `aria-label` on
  each tab so screen readers and the smoke suite's `data-testid` selectors
  are unaffected. Trivial presentation change under this record.
