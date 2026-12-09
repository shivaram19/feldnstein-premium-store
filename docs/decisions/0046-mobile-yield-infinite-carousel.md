# 0046. Mobile Yield Cards Become an Infinite Looping Carousel

- Status: accepted

## Context

ADR-0044 rendered the mobile yield data as a stacked grid of cards (NN/g
small-screen table guidance). With 7 oils, that stack is roughly three
screens of identically-shaped content — the owner judged it a wall and
asked for a swipeable carousel for the table on mobile, looping infinitely.

## Decision Drivers

- Touch-first: swipe is the native mobile gesture; arrows/dots back it up.
- No dead-end: the 7th card must wrap to the 1st without scrolling backwards
  through all cards (that reads as "broken", not "loop").
- Nothing hover-only and nothing auto-advancing.

## Considered Options

1. Scroll-snap track with clone-of-first/last padding; landing on a clone
   re-bases instantly to the real slide. Native scrolling physics (momentum,
   rubber-band) for free; the jump is invisible because the clone is
   pixel-identical. — some bookkeeping (scroll-settle correction).
2. Transform-based track with pointer-drag math and no native scrolling. —
   must reimplement momentum, accessibility, and edge cases the browser
   gives us for free; rejected.
3. Stacked cards (status quo). — rejected by owner; three screens of
   same-shaped content buries the comparison argument.
N. Do nothing — keep the wall.

## Decision

Option 1, matching the house carousel pattern (MobileComparisonCarousel):
`w-full snap-center` slides, arrow buttons, 40px-dot pagination, swipe via
native overflow scrolling. The infinite loop uses one clone at each track
end and a settle-correction re-base; arrows wrap by stepping onto the clone
and letting the correction land on the real slide. No autoplay — NN/g
carousel research consistently finds auto-advancing carousels hurt reading
and accessibility; "infinite" here means the loop never dead-ends, not that
it moves on its own. Reduced-motion users get instant (non-animated)
scrolling. Cloned slides are `aria-hidden` so assistive tech does not read
the set twice.

Data model moved to `src/data/oilYields.js` (single numeric source shared
by the desktop table and the mobile cards).

Options and evidence assembled with AI assistance; the named human owner
remains accountable. Principle carrying most weight: user instructions
highest priority — owner directive overrides ADR-0044's card-grid choice,
with the accessibility floor (axe contract, no autoplay, aria-hidden clones)
held fixed.

## Consequences

- Easier: each oil is one swipe from any other; the economic argument keeps
  mobile users inside the section instead of losing them mid-wall.
- Harder: clone bookkeeping — resize mid-swipe can leave the track between
  slides; the settle-correction recovers on the next scroll. Accepted.
- Deferred: card peek (showing the next card's edge as a swipe affordance).
  The house pattern is full-width slides; dots + counter + hint label carry
  discoverability. Reopen if analytics show <N% of mobile users swiping past
  the first card.
- Two-way door: presentation-only; reverting restores the card grid branch.
