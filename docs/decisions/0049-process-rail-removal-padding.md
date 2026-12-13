# 0049. Process Section: Remove Step Rail, Mobile Padding 80px → 10px

- Status: accepted

## Context

Two owner directives after reviewing the live process section: (1) the step
segregation rail (icon mark + number + label + active underline over the
four preparation phases) is to be removed entirely; (2) the section's
mobile vertical padding, measured at exactly 80px (`py-20`), is to come
down to 10px.

## Decision Drivers

- Owner judgment call after seeing the shipped result — highest-priority
  instruction per the doctrine's instruction hierarchy.
- The rail duplicated information the step cards already carry (number,
  phase name); the owner judged it visual noise between the section head
  and the content.
- The 80px mobile padding predated the fold-fit rhythm (ADR-0045) and reads
  as wasted space on phones; desktop (96px, `lg:py-24`) is untouched.

## Considered Options

1. Remove the rail completely; keep the mobile swipe carousel and desktop
   grid as the only step surfaces. — the rail's mobile "navigator" job is
   already done by snap-scrolling itself; its desktop quick-jump is a
   nicety nobody asked to keep. Owner directive.
2. Restyle the rail instead of removing it. — contradicts the explicit
   "take this out."
3. Reduce padding at both breakpoints. — the owner named 80px, which is
   the mobile value; desktop at 96px was not mentioned, so it stays.
N. Do nothing.

## Decision

Options 1 and 3. The rail markup, its `activeStep` state, `goStep`, and
`onTrackScroll` tracking are removed from `ProcessSection`; the mobile
carousel keeps native snap-swipe navigation and the desktop grid needs
none. Mobile padding becomes `py-2.5` (10px), desktop keeps `lg:py-24`.

No test referenced the rail (verified by grep across smoke suite and
perception audit), so removal is presentation-only.

## Consequences

- Easier: less chrome between the section head and the four phases; the
  mobile section sheds 80px of dead space per side.
- Harder: none identified — the rail was the only consumer of the active
  step index.
- Reopen if: analytics show mobile users losing track of which phase they
  are on without the rail navigator (the dead-end risk ADR-0031 built the
  rail against) — the carousel's snap mechanics are the fallback.
- Two-way door: both changes are class/markup removals.
