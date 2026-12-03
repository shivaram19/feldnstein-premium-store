# 0033. Carousel merchandising: backend order, live card signals, visible controls

- Status: accepted

## Context

Internet research on ecommerce product carousels (UX Planet carousel
best-practices; NN/g mobile carousel findings; Baymard via technopulse;
Salesforce Storefront Next reference architecture; product-carousel swipe-rate
roundups) surfaced three gaps in our collection strip, all buildable with
data the backend already owns:

1. **No visible prev/next controls** on the collection carousel — we have
   keyboard arrows and a next-card peek, but the Amazon/UX-Planet canon is
   explicit visible controls; 46% of homepage carousels fail usability
   reviews largely on affordance.
2. **Cards ignore live backend state** — 54.1% of carousel interactors engage
   the first card, yet our cards show no live signal even though
   `/shop/products/{id}/batch` (pressed date, batch code, farmer) and
   per-variant sellable units (`StockAllocator`) already exist server-side.
   Traceability inside the carousel is our differentiator vs. discount-led
   competitors.
3. **Card order is seed order, not a business decision** — `/site/products`
   iterates `list("active", true)` with no rank; the first card (where the
   attention lands) must be merchandisable by the owner, not by insert order.

## Decision Drivers

- First-position content carries the strip (54.1% first-slide engagement);
  order = revenue lever, so it belongs in the backend where the owner edits.
- Honesty rule (ADR-0024): scarcity/batch pills may only state true backend
  facts — no manufactured urgency.
- DESIGN.md: disclosure pills are the brand's disclosure grammar; category
  navigators + arch cards already conform — the strip must not gain chrome
  that fights them.
- Small catalog (3–5 oils): N+1 queries per card are acceptable at render
  time but the 60s catalog cache makes embedding cheaper than client fan-out.

## Considered Options

1. **Embed rank + batch + availability in `/site/products`** (chosen) —
   one cache-friendly payload; frontend renders without extra calls;
   `sort_rank` column is admin-editable via the generated CRUD for free.
2. Frontend fan-out to `/shop/products/{id}/batch` per card — no schema
   change, but 3 extra calls per page view and no stock signal at all.
3. Full recommendations service (Salesforce pattern) — rejected as
   presumptive (YAGNI §3.2): 3–5 SKUs need merchandising, not ML.

## Decision

- `V25__oil_product_sort_rank.sql`: `sort_rank INT NOT NULL DEFAULT 100`
  on `oil_product`; seeded 10/20/30 (groundnut/sesame/coconut) so the hero
  oil leads. Entity gains `sortRank`; `SiteResource.products()` orders by
  it and returns it.
- `SiteResource.products()` additionally embeds per product:
  `currentBatch { batchCode, pressDate }` (via `CatalogInfoService`) and
  per variant `available` (via `StockAllocator.sellableUnits`).
- Collection cards render two honest pills when data exists: batch pill
  ("Pressed {date} · {code}") always when a released batch exists, scarcity
  pill ("Only N left") only when total available ≤ 10.
- Collection carousel gains visible prev/next circular controls (DESIGN.md
  pill grammar, 40px targets, disabled at scroll ends), all viewports —
  mobile keeps swipe as primary, arrows as the explicit affordance.

## Consequences

- Catalog payload grows slightly; the 60s cache means stock/batch pills lag
  reality by ≤60s — acceptable for display (cart add still enforces live).
- Admin can reorder the strip by editing `sortRank` in `g/oil-products`.
- `sort_rank NOT NULL DEFAULT 100` keeps existing admin payloads valid.
- Sunflower remains absent from the live strip until the backend catalog
  seeds it (separate owner decision).
- Measurable: rail/strip interaction (existing test-ids) + arrow usage;
  hypothesis: arrow clicks > 0 on desktop sessions, batch pill increases
  PDP opens from cards (Batch genealogy is the trust peak, ADR-0030).

## Amendments

(none yet)
