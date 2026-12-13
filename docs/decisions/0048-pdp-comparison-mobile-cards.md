# 0048. PDP Comparison Table: Mobile Drops Horizontal Scroll for Stacked Oil Cards

- Status: accepted

## Context

Owner report: on the product description page, "as I scroll I see the right
of the page gets scrolled." Systematic reproduction (document scrollWidth
swept continuously at 1440/1366/1280/768/390 on live and local) found zero
document-level overflow — but found one inner horizontal scroller on mobile:
`ComparisonTable`'s table is pinned to `min-w-[40rem]` (640px) inside an
`overflow-x-auto` wrapper with a sticky first column. On a 390px phone the
container is 342px wide, so ~300px of every comparison row hides behind an
internal horizontal scroll — the owner correctly read this as the page
scrolling right. Desktop was never affected.

## Decision Drivers

- The brutal fact: on a 390px viewport, four side-by-side comparison columns
  cannot be readable without horizontal scrolling — no styling fixes physics.
- The sticky-first-column pattern (the chosen mitigation at build time) is
  the industry *last* resort, not the first choice.
- The house already decided this exact question for the yield table
  (ADR-0044: desktop table, mobile stacked cards) — consistency of grammar.

## Considered Options

1. Mobile: one stacked card per oil (current oil first, highlighted), each
   card carrying all six attributes vertically; desktop table unchanged. —
   cross-oil comparison becomes vertical scrolling, which is the mobile
   gesture users already trust; identical grammar to ADR-0044.
2. Keep `overflow-x-auto` + sticky column; restyle (smaller text, fewer
   columns on mobile). — still a horizontal scroll the owner just rejected;
   smaller text fails legibility floors.
3. Per-attribute swipe carousel (the MatrixSection mobile pattern). — an oil
   is the comparison unit here, not an attribute; forces N×M swipes to
   compare two oils across all attributes. Rejected.
N. Do nothing — the owner lives with the scroller they flagged.

## Decision

Option 1. NN/g's small-screen table guidance ranks restructuring over
scrolling; the segregated grammar (real table on desktop, cards on mobile)
is already the project's accepted pattern from ADR-0044, so this aligns the
PDP comparison surface with it rather than inventing a third pattern. Every
oil card keeps its deep link to that oil's PDP — the table remains
navigation, not a dead end, on both layouts.

Options and evidence assembled with AI assistance; the named human owner
remains accountable. Principle carrying most weight: §3.9 choose the hard
choice — the hard fact confronted here is the 390px viewport, not the
easier restyle of a rejected pattern.

## Consequences

- Easier: no horizontal scrolling anywhere on the mobile PDP; comparison
  content is fully visible per oil.
- Harder: the six attribute rows × N oils now render twice (table markup and
  card markup) — presentation duplication of one knowledge source, the
  accepted cost of the segregation grammar (same as ADR-0044/0046).
- Deferred: peek/swipe affordance refinements; revisit if analytics show
  mobile users never scroll past the first oil card.
- Two-way door: presentation-only branch on a matchMedia query; reverting
  restores the sticky-column scroller.
- Verification record: full-scroll sweep at five widths must show zero
  inner horizontal scrollers on the mobile PDP (probe: elements with
  scrollWidth > clientWidth inside #productDetail).
