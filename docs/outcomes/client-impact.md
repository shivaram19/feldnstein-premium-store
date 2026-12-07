# Client outcomes and impact map

Date: 2026-12-07 · principle: the deliverable is the client's outcome, not
the engineering. Every capability we ship must answer: **what changes for
the business, how big is it, how do we know?**

The client: FELD·N·STEIN owner-operator — a single-brand D2C cold-pressed
oil business (Mothadaka, Guntur) selling on the website, managed through
the admin console, transacting on UPI/card rails.

## Outcome map — shipped work → business impact → measurement

### 1. Agentic-readiness tier (ADR-0043, 2026-12-07)

**Outcome:** the store becomes *selectable by AI shopping agents* — the
fastest-growing referral channel in commerce.

- Evidence of stakes: AI-referred retail traffic +393% YoY (Q1 2026) and
  converts **+54% better** than other traffic (Adobe, May 2026); ChatGPT ≈
  20% of Walmart's referral traffic. Wrong prices in structured data get a
  store delisted from agent comparison — we removed the stale ₹625/600/800/800
  claims and made the live price the only price.
- **Impact for the client:** every shopper who asks an agent "best
  cold-pressed groundnut oil in Andhra" gets an answer that can now include
  FELD·N·STEIN with verified provenance — and any agent-completed purchase
  converts at the measured premium. The PDP's admin-approved batch figures
  are exactly the verifiable claims that make a small farm brand win
  against industrial brands in agent comparison.
- **Leading indicator (instrumented):** MCP server tool-call log — agent
  adoption shows here months before revenue attribution is possible.
- **Lagging indicators:** AI-referral share in site analytics; agent-quoted
  price accuracy (parity audits in the perception pipeline).

### 2. Batch yield claims gate (ADR-0041, 2026-12-07)

**Outcome:** provenance the client can *defend* — economics figures reach
the site only after admin approval, with four-eyes and a recompute check.

- **Impact for the client:** (a) customer trust — the "Pressed From: X kg →
  Y ml" row is a claim an auditor, a competitor, or FSSAI can challenge; it
  is now backed by an approval trail, not a typing decision. (b) Agent-era
  advantage — verified-yield data is a selection signal shopping agents use;
  the client publishes it when industrial brands can't. (c) Economics
  hygiene — a wrong public yield misstates unit economics; the 409 recompute
  check stops silent drift.
- **Leading indicator:** claims approved per week; time from pressing to
  claim approval (target: same day — one approve click).
- **Lagging indicator:** provenance engagement (PDP row viewed → add-to-cart
  correlation, measurable via the existing event hooks).

### 3. Agent observability store (ADR-0042, 2026-12-07)

**Outcome:** every change to the site is now provable before/after, per
check, forever — evidence, not memory.

- **Impact for the client:** when a UI change breaks conversions, the
  client doesn't pay for a week of guessing — the audit history names the
  check that drifted and when. Same discipline transfers to agent-era
  commerce: if an agent starts quoting wrong stock, the trace exists.
- **Leading indicator:** perception audits ingested per week (already live —
  runs on both origins are in the store).
- **Lagging indicator:** regression catch time (time from break to
  identified cause) — baseline: days of manual checking; now: the next
  audit run.

### 4. UI perception pipeline (ADR-0040, earlier rounds)

**Outcome:** a store that doesn't lose buyers to friction — tap targets,
contrast, overflow, and WCAG defects are measured on every deploy across 6
surfaces × 2 viewports.

- Evidence of stakes: Baymard's checkout research attributes a large share
  of cart abandonment to fixable friction (documented in
  `docs/research/epistemic-map.md`, corrected to 70.22% order-abandonment
  rates).
- **Impact for the client:** every mobile visitor who would have bounced on
  a 44px-below-target or unreadable price now completes the purchase. For a
  D2C brand whose traffic is increasingly mobile and increasingly
  agent-referred, this is direct revenue protection.

### 5. CMS + derived-values rules (ADR-0038/0033)

**Outcome:** the client edits their own site copy without a developer, and
the numbers on the site can never disagree with what the backend charges.

- **Impact for the client:** marketing agility (same-day campaign copy) and
  zero margin leak from stale discount text — the subscription discount is
  charged and displayed from one backend constant.

## Review cadence

Monthly: outcome review against the leading indicators above. Any ADR whose
leading indicator stays flat for two consecutive reviews gets its premise
re-examined (evidence over intuition — the same standard we apply to code).

## Honest caveats

- Agentic-commerce impact for a small Indian D2C brand is **early-stage**:
  the protocols are live globally, but Indian agent checkout (NPCI UAP) is
  still pending RBI approval. The MCP + schema + llms.txt work is cheap
  insurance with asymmetric upside — the leading indicators above will tell
  us if agents actually come.
- The +54% AI-referral conversion premium is a market-wide average, not a
  promise for this store; it sizes the prize, not the payout.
