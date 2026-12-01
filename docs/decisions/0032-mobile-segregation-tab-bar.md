# 0032. Mobile segregation tab bar

- Status: accepted

## Context

ADR-0031 segregated the collection (rail anchors: logo above label, active
underline). The owner asked to extend the same segregation grammar to mobile
chrome, grounded in a study of mobile e-commerce UX patterns: the Amazon
mobile PDP screenshot the owner supplied shows a persistent bottom tab bar
(Home / You / Cart / Menu — icon above label); Anveshan mobile leads with
the same icon+label category rails; feldnstein.com itself floats WhatsApp
bottom-right. Our mobile chrome had no bottom navigation at all — every view
switch required scrolling back to the top header.

## Decision Drivers

- ~70–75% of Indian e-commerce traffic is mobile (§C); thumb-zone law
  (Fitts #20) puts primary navigation at the bottom edge.
- Segregation consistency: the tab bar must speak the same visual grammar
  the rail established (icon above label, active marker) — one language,
  not two.
- No target competition with existing floats (WhatsApp owns bottom-right,
  BackToTop bottom-left — both already lift to bottom-20 on mobile).

## Considered Options

1. **Persistent bottom tab bar (4 tabs: Home / Oils / Cart / Account)** —
   Amazon grammar; O(1) access to the three core loops (browse, basket,
   identity) from any scroll depth.
2. Header-only navigation (status quo) — zero new chrome, but every switch
   costs a scroll to top; on a long single-page store that is the exact
   "extra work for the eyes" ADR-0031 set out to remove.
3. Floating action button with expanding menu — one thumb target, but adds
   a tap per switch and hides destinations behind an affordance.

## Decision

Option 1, with deliberate absences: the bar hides on the PDP (StickyATCBar
owns the bottom there, as on Amazon's PDP) and on checkout (Baymard: remove
all escape chrome at commitment). Four tabs only (Hick #19 guard). Tabs:
Home, Oils (scrolls to the collection rail), Cart (live item badge),
Account. A `lg:hidden` breakpoint keeps desktop untouched. Content gets a
mobile-only bottom spacer so the bar never covers the footer.

## Consequences

- Mechanism: persistent bottom nav converts view-switching from
  scroll-then-tap (two gestures, off-screen target) to one in-zone tap
  (Fitts #20); icon+label segregation carries recognition before reading
  (Treisman/Paivio, per ADR-0031); the live cart badge keeps system-status
  visibility (Nielsen #1) one glance away.
- Measurable expectation: tab usage distribution (test-ids
  `tab-home|oils|cart|account`); hypothesis: Oils + Cart dominate, and
  mobile view-switching no longer requires scroll-to-top.
- Two-way door: unmount removes the bar and spacer; no data or API touched.

## Component audit executed against this ADR (2026-11-30)

Headless pass at 375×812 across all seven views (home, product, cart,
checkout, account, track, policy) measuring three research-backed standards:
no horizontal overflow; tap targets ≥40px (Fitts #20; Apple HIG 44pt / WCAG
2.5.8 AA 24px floor); input font ≥16px (iOS focus auto-zoom). Result: 0
overflow, 0 undersized inputs, 0 failing targets after fixes — the lone
exception is the raw Radix switch glyph (32px) whose entire row is the
clickable toggle, exceeding the rule in effective area.

Fixes applied per component: Header (logo/lang-toggle 44px), collection
cards (name + rating rows), collection carousel (keyboard arrows + focus
ring + `aria-roledescription` per the Slider Revolution accessibility canon;
next-card peek verified present), matrix carousel dots (40px buttons around
6px ink), PDP (back link, header rating, subscribe row as whole-row toggle),
cart (40px steppers, remove row), comparison table oil links, footer (link
groups, support rows, find-us, sound toggle all 40px), policy back link,
`.input` raised to 16px globally, toast raised above the tab bar on mobile.

Amendment (2026-11-30, alignment audit G1): `#toast:empty { display:none }` —
the empty toast's padding made it a permanent 48×24px forest pill peeking
~20px at bottom-center on every page (worse on mobile: directly above the
tab bar). Hide transform (150% of 24px) could never clear it. Empty → no
box; live toasts unaffected (smoke toast assertion still passes).
