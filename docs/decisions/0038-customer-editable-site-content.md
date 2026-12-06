# ADR-0038: Site-wide customer-editable content (pages → sections → components)

- Status: accepted
- Date: 2026-12-06
- Owners: Rajneesh (engineering), client (content)

## Context

The client directive: "website → pages → sections → components — these have
to be modified by the customer." The platform already has a content-block
spine (V8 `content_block` table; public `GET /site/content`; admin
`/g/site-content/{key}` CRUD behind RBAC; `SiteContentScreen` editors;
storefront `ContentContext` merge-with-static-fallback) covering hero,
banner, ticker, testimonials, and product marketing copy (ADR-0013 lineage).
Everything else — section headings, process copy, subscription pitch, footer
contact — is hardcoded in the storefront bundle, so every copy tweak is a
developer deploy.

## Decision Drivers

- The client (non-technical) must edit copy without a deploy (client directive).
- Never a broken page: bad/absent content must degrade to the shipped
  defaults, never a blank section (existing ContentContext rule).
- Prices, stock, batch data stay server-authoritative — out of scope for
  freeform editing (ADR-0033).
- Telugu vernacular slice stays hand-written (ADR-0029); machine-edited
  overrides apply to English only, matching the established Hero rule.
- YAGNI on structure: reuse the generic `content_block` key→JSON model; no
  new tables, no new services.

## Considered Options

1. **Extend the existing content-block spine** — new block keys
   (`section:heads`, `process:copy`, `subscribe:main`, `footer:main`),
   typed admin editors + one advanced any-key JSON editor, storefront merge
   with static fallback. Zero backend change (the block store is already
   generic key→JSON).
2. **Adopt a headless CMS** (Strapi/Directus) — richer editing UX, but a new
   service to host, secure, and back up on the droplet; duplicates auth,
   media, and audit we already have. Rejected: operational weight for a
   single-tenant store.
3. **Git-based CMS** (Decap/Tina) — edits become commits; deploy-coupled,
   slow feedback, conflicts with the "customer edits go live" requirement.
   Rejected.

## Decision

Option 1. Block catalog (this round):

| Block key | Page → section → component | Payload |
|---|---|---|
| `hero:main` ✓ | Home → Hero | headline, subcopy, imageUrl |
| `ticker:items` ✓ | Home → Ticker strip | items[] |
| `banner:main` ✓ | Global banner | text, imageUrl |
| `testimonials` ✓ | Home → Testimonials | items[] |
| `section:heads` | All section heads | per-section `{label,title,sub}` for collection/process/matrix/subscribe/testimonials |
| `process:copy` | Home → Process | `{title,sub}` + per-step `{short,body}` overrides keyed by step id |
| `subscribe:main` | Home → Subscription | heading, sub |
| `footer:main` | Global footer | about blurb, store/mill lines, email |
| product marketing ✓ | PDP | badge, shortDesc, longDesc, card image (existing screens) |

Rules:
1. **Static copy remains canonical default.** A block overrides only when
   present and well-formed; anything missing falls back per-field.
2. **English-only overrides.** When the buyer selects Telugu, the
   hand-written dictionary wins (ADR-0029); overrides render only in EN —
   the exact Hero rule.
3. **Titles render as plain text when overridden** (no `<em>` markup);
   defaults keep their typographic emphasis.
4. **Admin gets typed editors for the common blocks plus an Advanced
   (any-key JSON) editor** so every block — including future ones — is
   reachable without a code change. JSON is validated client-side before
   save; the backend already rejects nothing (store is schemaless), so the
   storefront's per-field fallback is the safety net.
5. **Excluded from freeform editing** (would break layout/trust if wrong):
   matrix comparison rows, prices/stock/batch pills, nav structure, policy
   legal text (policies change via developer + ADR until a legal-review
   workflow exists).
6. **Derived values are never editable copy** (amendment, 2026-12-06):
   any number the backend charges or computes (prices, discount %, GST,
   ₹/L, stock, loyalty, ratings) is defined once in the backend and flows
   to the UI via `/site/products`, `/shop/cart`, or `GET /site/config`
   (added this round — single-sources the subscription discount that lived
   in three places). Content blocks carry prose only. The full
   component→source→formula map and citations (Codd 1970 update anomaly;
   Hunt & Thomas DRY; Baymard checkout-abandonment research; NN/g trust;
   Stripe display-what-you-charge) are in
   `docs/research/customer-editable-content-research.md` §10.

## Research Basis

Every driver and rule above is traced to a paper, standard, or named
practitioner in `docs/research/customer-editable-content-research.md`
(Frost's Atomic Design; Shopify sections-everywhere; McGrane's chunks-not-
blobs and NPR's COPE; the CSS cascade as the fallback model; Keith's
resilient-web fallback doctrine; Shingo's poka-yoke for constrained
editors; Shneiderman's direct manipulation as the staged end state;
RFC 5861 for the 60s cache; Saltzer & Schroeder + Clark & Wilson for the
RBAC/audit gate). Field length limits come from our own measured layout
envelopes (height-system audit, 2026-12-05).

## Consequences

- Copy changes stop requiring deploys; the 60s `/site/content` cache bounds
  propagation to ~1 minute.
- The block catalog is the contract: new storefront sections must register
  their keys here and implement the fallback rule.
- Risk: freeform titles can overflow designed layouts. Mitigation: typed
  editors carry `maxLength` hints; the Advanced editor is labelled as such.
- Telugu drift is possible (EN edited, TE not). Accepted and documented —
  the language toggle is a glance layer, not full translation (ADR-0029).
