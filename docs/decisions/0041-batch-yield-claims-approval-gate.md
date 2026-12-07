# 0041. Batch yield claims with admin approval gate

- Status: accepted

## Context

The PDP states batch provenance (batch code, press date, yield — ADR-0030).
The next provenance fact the business wants on the site is the raw-material
link: how much seed produced how much oil ("pressed from X kg of groundnut →
Y ml of oil"). These numbers are **economics** — a wrong yield on a public
page misstates unit economics to customers and competitors, and a seed-to-oil
figure is exactly the kind of claim a food-safety or advertising audit can
challenge. The batch row is currently published the moment a batch is
RELEASED with no human check on the figures.

In-repo precedent for pre-publication human gates already exists: moderated
reviews (ADR-0028, admin approves before a review renders) and the
derived-values rule (ADR-0038, business numbers single-sourced from the
backend so client copy can never drift from the charge).

## Decision Drivers

- Economics integrity: published seed→oil figures must match the production
  ledger, and a human must vouch for them before they are public.
- Traceability: the claim binds the raw material (seed kg, farmer) to the
  sellable volume (oil ml) per batch, in one query the PDP already consumes.
- No drift: the storefront must have no client-side default for these
  numbers — absent backend data means the row simply does not render.
- Operational fit: operators already record batches daily; the gate must add
  one approve click, not a new workflow.

## Considered Options

1. Publish batch figures directly on RELEASED status — zero friction; no
   gate at all. Rejected: the requirement is explicit that economics numbers
   reaching the site pass admin approval first.
2. Separate publish flag on the production_batch row — one extra column; but
   two sources of truth (batch status vs publish flag) and no audit trail of
   who approved which figures when.
3. **Batch yield claim table with DRAFT → PENDING → APPROVED/REJECTED
   lifecycle (chosen)** — the gate and the numbers live in one row with
   submitter/reviewer/timestamps; the public payload reads only APPROVED
   rows; four-eyes and a recompute check make approval meaningful.
4. Do nothing — keep publishing unvetted figures; cost: a single mis-typed
   yield reaches every visitor and any auditor until someone notices.

## Decision

Chosen option 3. A `batch_yield_claim` row snapshots the batch's seed
quantity and computed oil volume (seed_qty_kg; oil_yield_litres × 1000 =
oil_ml; oil_ml ÷ seed_qty_kg = ml_per_kg) at claim creation. OPERATOR creates
and submits; ADMIN approves or rejects; the submitter cannot approve their
own claim (four-eyes), and approval recomputes the snapshot against the
batch's current values — a mismatch (batch edited after claiming) returns 409
and forces a fresh claim. `CatalogInfoService.currentReleasedBatch` adds
`seedsKg`/`oilMl`/`mlPerKg` **only when an APPROVED claim exists** for the
batch; the PDP hides the line when the fields are absent. One open claim per
batch: create is refused while a DRAFT, PENDING, or APPROVED claim exists;
REJECTED frees the batch for re-claiming.

Principles carrying the most weight: evidence over intuition (the gate is a
control, not a feeling — approval recomputes rather than rubber-stamps) and
snapshot immutability (a published claim is a historical assertion, same
reasoning as the stock-movement ledger in V5). Options and implementation
substantially drafted with AI assistance (Kimi); the named human owner
(Rajneesh) is accountable for the decision.

Pre-publication review follows the ADR-0028 moderation precedent; four-eyes
follows the standard separation-of-duties control for financial figures.
Alternatives of free-text admin-edited claims and publish flags were rejected
as documented above.

## Consequences

- Migration V26 adds `batch_yield_claim`; `production_batch` is unchanged.
- Storefront PDP shows the "Pressed From" line only when the backend
  supplies approved figures — copy cannot drift because there is no
  client-side default.
- Admin console gains a "Yield Claims" screen (create from batch → submit →
  approve/reject) following the existing Batches screen patterns.
- Two-way door: the table and public fields are additive; a wrong approved
  claim can be superseded by re-claiming after rejection, and the public
  contract stays "absent = hidden". Reopen evidence: if approval latency
  blocks daily pressing records, batch the review into the existing QC step.
