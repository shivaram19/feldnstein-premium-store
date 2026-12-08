# 0044. Seed-to-Oil Yield Transparency Table on Storefront

- Status: accepted

## Context

Customers see bull-pressed oil prices (₹800/L groundnut) next to refined-oil
shelf prices and have no reference point for why the artisanal product costs
more. The business holds a standard industry table of raw seed mass required
to produce 1 litre of oil across three extraction methods (refined,
cold-pressed, bull-pressed/gaanuga). It was not on the website.

Not being decided: the figures themselves — they are an external reference
(industry-standard ranges supplied by the owner), not computed by us. Batch-
specific verified figures remain governed by ADR-0041's approval gate.

## Decision Drivers

- Price-objection handling must be evidence-shown, not claimed ("3–3.5 kg
  seed per litre" is a concrete, checkable reason for the premium).
- Transparency is the brand's core differentiator — hiding yield economics
  undercuts the same positioning the process section sells.
- Numbers render on viewports from 360px to 4K; numeric comparison on phones
  must not degrade.

## Considered Options

1. Dedicated section on the landing page after the process story —
   zero navigation friction, capitalises on the narrative context the
   process cards just built. Static copy (like the process cards themselves).
2. Standalone `/transparency` route — deeper, but adds a navigation item and
   a page nobody asked for (YAGNI; no evidence of demand for a separate page).
3. Put it on each PDP only — reaches only visitors already on a product page;
   abandons the landing-page price-objection audience.
N. Do nothing — price objection answered only by marketing adjectives; the
   table already exists offline and customers ask on WhatsApp instead.

## Decision

Option 1: a static `YieldTableSection` mounted directly after `ProcessSection`
in `App.jsx`. Desktop renders a real `<table>` (numeric rows/columns align,
aiding cross-method comparison); ≤767px collapses each oil into a stacked card
(NN/g guidance on small-screen tables, e.g. "Responsive Tables" / data-table
mobile patterns). The bull-pressed column is visually emphasized because it is
the column the brand is arguing from. A footnote links the static reference
ranges to ADR-0041: verified per-batch yields appear on PDPs only after
admin approval, keeping the two claims consistent by construction.

Options and evidence were generated with AI assistance; the named human owner
remains accountable. Principle carrying most weight: evidence over intuition
(first-principles §3.8) — this is a claim-support surface, so the UI exists
to expose checkable numbers, not persuasion copy.

## Consequences

- Easier: price-premium justification is now self-serve; WhatsApp volume for
  "why so expensive" should fall (lagging indicator to watch in
  docs/outcomes/client-impact.md).
- Harder: the reference table can go stale; owner must confirm ranges when
  seed economics shift. The ADR-0041 gate already covers batch-level drift.
- Deferred: CMS-editable figures (ADR-0038 covers section heads only today).
  Reopen if the owner requests figure edits without a deploy.
- Two-way door: section is a pure presentational component; relocation or
  CMS-ification is a mechanical move.
