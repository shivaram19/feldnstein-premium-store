# 0047. Adopt "Choose the Hard Choice" as a Named First Principle

- Status: accepted

## Context

The owner issued a standing tie-break directive: *"easy choices, hard path;
hard choices, easy path — every time choose the one that's hard by
intelligently facing the brutal facts."* Left implicit, it applies
inconsistently; the principles catalog in `docs/engineering/first-principles.md`
is the binding home for standing decision lenses.

## Decision Drivers

- Tie-breaks recur constantly (this project's last four ADRs each contained
  one); they need a named, citable rule rather than re-derivation.
- The rule must be falsifiable: "hard" defined as *confronts the most
  verifiable fact now*, not "most code" or "most impressive".
- It must not collide with KISS (§3.1) — complexity still must pay rent; the
  hard choice is usually more rigor, rarely more machinery.

## Considered Options

1. Add as principle §3.9 in the doctrine catalog, with an operational
   definition and the project's own brutal facts as anchors.
2. Keep as an unwritten owner preference — zero process cost, but invisible
   to agents and future maintainers; unenforceable.
3. Add only to AGENTS.md — visible, but AGENTS.md defers to the doctrine for
   principles; would fork the source of truth.
N. Do nothing — decisions revert to momentum when the owner isn't present.

## Decision

Option 1: new doctrine principle §3.9, "Choose the hard choice," citing the
owner's directive and Collins' Stockdale framing (Good to Great, 2001 —
"confront the brutal facts") as its intellectual anchor. Operational
definition: when options meet requirements equally, prefer the one that
subjects itself to the hardest verifiable fact — a measurement, an audit,
an accessibility floor, an admin approval gate, a recorded reversal path —
over the one that is merely easier to build or demo. Record the brutal facts
from this project's own history as worked examples (fold rhythm measured
rather than assumed; axe contract including the static fallback that live
masked; yield numbers gated by four-eyes approval; clone-bookkeeping carousel
over autoplay).

Options and wording assembled with AI assistance per §6; the named human
owner remains accountable. Principle carrying most weight: this *is* a
principle-catalog decision, so §5 recording discipline applied to itself.

## Consequences

- Every future ADR's "Decision Drivers" has a citable tie-breaker.
- "Hard" remains bounded by KISS/YAGNI: the principle demands rigor, not
  machinery; a record must say which fact the hard choice confronted.
- The doctrine file changes → AGENTS.md's pointer to it still holds; no
  AGENTS.md edit needed (it defers to the doctrine by reference).
- Two-way door: the principle can be amended in place for factual
  corrections; supersession would need a new record per §5.
