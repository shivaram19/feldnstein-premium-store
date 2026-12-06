# Research basis — customer-editable site content (ADR-0038)

Date: 2026-12-06. Scope: every design decision in "the customer modifies
pages → sections → components" is traced to a peer-reviewed paper, a
canonical standard, or a named practitioner with a shipped system. This doc
is the provenance record; ADR-0038 is the decision.

## 1. The pages → sections → components hierarchy itself

**Decision:** content is addressable at three granularities — page (Home,
PDP, footer-as-global), section (Hero, Collection, Process…), component
(headline, subcopy, step card, contact line).

- **Brad Frost — *Atomic Design* (2013 essay series; 2016 book, A Book
  Apart).** The canonical practitioner articulation of UI as a hierarchy
  (atoms → molecules → organisms → templates → pages). Our block catalog
  keys (`section:heads`, `process:copy` with per-step entries) are Frost's
  organisms/templates made addressable: the customer edits at the organism
  level, never at raw-markup level.
- **Shopify — "Online Store 2.0 / sections everywhere" (2021, Shopify
  Engineering).** The largest deployed proof that merchant-editable
  *sections* with typed settings and shipped defaults is the workable
  granularity for non-technical store owners. Our per-section `{label,
  title, sub}` payloads mirror Shopify's section settings schema.
- **WordPress — Gutenberg / Full Site Editing (Matt Mullenweg, 2018–2022).**
  Blocks as the unit of customer editing; templates render even when a
  block is absent. Same fallback contract as ours.

## 2. Structured chunks, not freeform blobs

**Decision:** blocks carry typed fields (`headline`, `sub`, `steps{}`),
never raw HTML.

- **Karen McGrane — *Content Strategy for Mobile* (2012, A Book Apart)** and
  her "chunks, not blobs" doctrine: structured fields survive redesign and
  reuse; WYSIWYG blobs rot. Also the source of **COPE — "Create Once,
  Publish Everywhere"**, coined by **Dan Jacobson at NPR (2011)** — our
  single block feeding web + future surfaces is COPE.
- **Charles Goldfarb — ISO 8879 SGML (1986), *The SGML Handbook* (1990).**
  The original formal argument for separating content from presentation;
  every structured-content system since (XML, JSON content models,
  Contentful) is a descendant.
- **Sara Wachter-Boettcher & Eric Meyer — *Design for Real Life* (2015)**
  and Wachter-Boettcher's *Technically Wrong* (2017): content fields must
  assume hostile real-world input (long names, missing images) — hence
  per-field fallback rather than all-or-nothing blocks.

## 3. The fallback cascade (override → shipped default, per field)

**Decision:** an override replaces a default field-by-field; absent or
malformed fields silently fall back; the page can never render blank.

- **Håkon Wium Lie & Bert Bos — CSS (W3C, 1994–1996).** The cascade is the
  proven mental model: layered overrides over guaranteed defaults, resolved
  deterministically at render time. Our `override?.field ?? default` merge
  is the cascade reduced to one author layer over one UA layer.
- **Jeremy Keith — *Resilient Web Design* (2015, free online book).**
  Progressive enhancement formalized: the baseline (static bundle copy)
  always works; enhancement (API content) is additive. An API outage leaves
  the store fully readable — verified by our smoke suite's offline path.
- **Nielsen & Norman — "defensive design" practice** (NN/g articles on
  error-tolerant design): never present an empty state the user cannot fix;
  the fix for missing content is the default, not an error message.

## 4. Constrained editors as error prevention (poka-yoke)

**Decision:** typed admin editors with `maxLength` hints and required-field
checks for common blocks; the freeform JSON editor exists but is labelled
"Advanced" and validates JSON before save.

- **Shigeo Shingo — *Zero Quality Control: Source Inspection and the
  Poka-Yoke System* (1986, English trans. Productivity Press).** Design the
  input so the error cannot occur, instead of inspecting afterwards. A
  three-field form for a section head makes "customer pasted 4 KB of HTML
  into the title" structurally impossible in the typed path.
- **Don Norman — *The Design of Everyday Things* (1988; rev. 2013).**
  Constraints and forcing functions as the primary defence against slips.
- **Jakob Nielsen — "10 Usability Heuristics" (1994; Nielsen Norman Group).**
  Heuristic #5 (error prevention) and #9 (recognize, diagnose, recover):
  inline JSON validation before save beats a backend rejection after.

## 5. English-only overrides over the hand-written Telugu dictionary

**Decision:** customer edits apply to English; Telugu stays in the
hand-written dictionary (ADR-0029).

- **Erik Hersman / "transcreation" practice in GILT industry (LISA
  guidelines)** and practitioner writing by **John Yunker — *The Art of
  Global Listening* (2022)** and his Web Globalization work: brand-voice
  languages are transcreated by humans, not edited as an afterthought of
  the source language. Mixing customer-typed English into the Telugu layer
  would break the vernacular layer's integrity — so the layers are kept
  separate by rule, matching the Hero precedent.

## 6. Direct, near-render editing as the end state

**Decision (staged):** this round ships form-based editors in the admin;
the catalog is designed so an in-context "click the section to edit it"
layer can be added without changing the block model.

- **Ben Shneiderman — "Direct Manipulation: A Step Beyond Programming
  Languages" (CACM, 1983).** The founding paper for edit-what-you-see.
- **Hutchins, Hollan & Norman — "Direct Manipulation Interfaces" (Human
  Computer Interaction, 1985).** Formalized why editing near the rendered
  object beats remote forms; our Advanced/typed split is the pragmatic
  middle rung on that ladder.
- Practitioner proof: **Shopify theme editor** and **Webflow** both pair a
  live preview pane with the settings form — the pattern our admin can grow
  into (preview iframe against `/site/content`).

## 7. Propagation: 60 s cache + stale-while-revalidate

**Decision:** customer saves go live within ~1 minute; reads never block on
the database.

- **Mark Nottingham — RFC 5861 (2010), `stale-while-revalidate`**, and
  **RFC 9111 (HTTP Caching, 2022)**: bounded staleness is the industry
  contract for content that changes rarely and must read fast. A store's
  copy is exactly that workload.
- Practitioner: **Netlify/Next.js ISR** (Guillermo Rauch's team) popularized
  "serve cached, revalidate behind" for merchant content — same trade-off,
  same bound.

## 8. Authorization and audit on edits

**Decision:** writes only via `/g/site-content` behind the existing RBAC +
admin gate; every block row carries updated_by/updated_at (V8 schema).

- **Saltzer & Schroeder — "The Protection of Information in Computer
  Systems" (Proc. IEEE, 1975).** Least privilege: the public storefront
  token can read content, never write it.
- **Clark & Wilson — "A Comparison of Commercial and Military Computer
  Security Policies" (IEEE S&P, 1987).** Commercial integrity model:
  writes go through controlled interfaces with attribution — the audit
  columns are the Clark-Wilson "transaction" record.

## What this changes in the implementation (checklist)

1. Typed editors first, Advanced JSON last and labelled (§4).
2. Every override merge is per-field with `??` fallback (§3).
3. No raw HTML fields anywhere in the catalog (§2).
4. Telugu dictionary untouched by the CMS (§5).
5. Block keys registered in the ADR-0038 catalog table before use (§1).
6. `maxLength` hints on title/sub fields (§4) — titles ≤ 90 chars, subs
   ≤ 220, body ≤ 400, matching the measured layout envelopes from the
   height-system work (2026-12-05).

## Sources

1. Frost, B. *Atomic Design*. A Book Apart, 2016.
2. Shopify Engineering, "Online Store 2.0", 2021.
3. McGrane, K. *Content Strategy for Mobile*. A Book Apart, 2012.
4. Jacobson, D. "COPE: Create Once, Publish Everywhere", NPR, 2011.
5. Goldfarb, C. *The SGML Handbook*. OUP, 1990 (ISO 8879:1986).
6. Wachter-Boettcher, S. & Meyer, E. *Design for Real Life*. A Book Apart, 2015.
7. Lie, H.W. & Bos, B. *Cascading Style Sheets, level 1*. W3C REC, 1996.
8. Keith, J. *Resilient Web Design*. 2015 (resilientwebdesign.com).
9. Shingo, S. *Zero Quality Control: Source Inspection and the Poka-Yoke
   System*. Productivity Press, 1986.
10. Norman, D. *The Design of Everyday Things*. Basic Books, 1988/2013.
11. Nielsen, J. "10 Usability Heuristics for User Interface Design". NN/g, 1994.
12. Shneiderman, B. "Direct Manipulation: A Step Beyond Programming
    Languages". CACM 26(8), 1983.
13. Hutchins, E., Hollan, J., Norman, D. "Direct Manipulation Interfaces".
    HCI 1(4), 1985.
14. Nottingham, M. RFC 5861, "HTTP Cache-Control Extensions for Stale
    Content", 2010; Fielding et al., RFC 9111, 2022.
15. Saltzer, J. & Schroeder, M. "The Protection of Information in Computer
    Systems". Proc. IEEE 63(9), 1975.
16. Clark, D. & Wilson, D. "A Comparison of Commercial and Military
    Computer Security Policies". IEEE S&P, 1987.
17. Yunker, J. *The Art of Global Listening*. 2022 (web globalization
    practice).

## 9. Till-date evidence (2025–2026): the pattern is "headless", the product is ours

Question re-validated on 2026-12-06: should customer-editable content live in
our own Quarkus/PostgreSQL backend, or in a third-party headless CMS? The
current literature validates the **pattern** (API-first, headless,
component-addressable content) — and nothing in it requires buying the
pattern as a product:

- **MACH Alliance — 2025 Global Annual Research (561 enterprise IT
  decision-makers).** 87% of organizations increased their MACH
  (Microservices, API-first, Cloud-native, Headless) share of stack over the
  year; 93% report the investment met or exceeded ROI expectations. Our
  `GET /site/content` + admin `/g/site-content` spine is API-first and
  headless by construction — the two MACH pillars that matter at
  single-tenant scale — without the microservice count we don't need.
  (machalliance.org, 2025 Annual Research Report)
- **Gartner — 2025 Magic Quadrant for Digital Experience Platforms** added
  composability as a mandatory criterion, projecting ~70% of organizations
  required to adopt composable technology by 2026 (up from 50% in 2023).
  The direction of the industry is content-behind-API; we are already there.
- **Storyblok — CMS Usage Statistics 2025:** 69% of headless adopters report
  improved time-to-market, 58% better site performance. Our measured analog:
  copy changes went from a full build+deploy cycle to a ≤60 s cache window.
- **Headless CMS market sizing (MarketIntelo, 2026):** $2.1 B (2025) →
  $12.8 B (2034), 22.6% CAGR — the category is mature enough that its design
  grammar (blocks, drafts, previews) is settled and safe to borrow.
- **Nubank — "Mobile Server-Driven UI at Scale", QCon London 2025.** The
  strongest named practitioner case for backend-driven UI in production:
  content/layout served from the backend with client-side fallbacks, at
  tens of millions of users. Our block catalog is the small-scale version
  of the same contract.
- **Forrester TEI (commissioned by Salesforce, Feb 2024):** composable
  storefront adoption modeled at 271% 3-year ROI, driven mostly by
  developer-capacity release — exactly the "copy tweaks stop being
  deploys" effect ADR-0038 targets.
- **Build-vs-buy boundary (practitioner consensus, 2025–2026 guides):**
  third-party headless CMSs earn their license when content is
  multi-channel, multi-team, multi-locale with editorial workflows. For a
  single-tenant storefront with one editor and four block types, the
  vendor adds a second auth system, a second datastore to back up, and a
  network dependency inside the render path — costs with no offsetting
  feature we lack. If editorial workflow (drafts, approvals, scheduling)
  becomes a requirement, that is the documented re-evaluation trigger.

**Conclusion (till date, 2026-12-06):** extend our own backend. The
research consensus endorses the architecture we already run; the buy
option is parked behind a concrete trigger (editorial workflow need), not
behind taste.

## 10. Derived values are computed where they are charged — never typed (2026-12-06)

Client directive: "granular details that are connected, and where the math
is involved, automated." Rule: any number the storefront *displays* that the
backend *charges or computes* must be defined once, in the backend, and
flow to the UI — the CMS edits prose, never math.

### The map: every number on the storefront, its source, its formula

| Display | Component | Authoritative source | Formula | Status |
|---|---|---|---|---|
| Price (incl. GST) | cards, PDP, cart | `price_config` via `/site/products` | server `PriceConfig.amountInclGst()` | server-defined ✓ |
| MRP strikethrough | PriceBlock | static catalog / server variant | as stored | ✓ |
| "% OFF" badge | `pdp/PriceBlock.tsx` | server price + MRP | `round((mrp−price)/mrp×100)` | derived client-side from server inputs ✓ |
| ₹/L | `pdp/VariantSelector.tsx` | server price + sizeMl | `round(price/(sizeMl/1000))` | derived from server inputs ✓ |
| Price range on card | ContentContext | server variant prices | `min–max(priceInclGst)` | derived from server inputs ✓ |
| Scarcity pill | cards | `StockAllocator.sellableUnits` | server | server-computed ✓ |
| Batch pill | cards | newest released batch | server | server-computed ✓ |
| Cart subtotal/GST/total | Cart/Drawer | `/shop/cart` | server `CartService` | server-authoritative ✓ |
| **Subscription discount %** | SubscribeSaveRow, CheckoutView | **was: 3 hardcoded copies** (`CustomerOrder.java` 0.10, `SubscribeSaveRow` 10, CheckoutView text "10%") | `subtotal × rate`, GST scaled: `gst × (sub−disc)/sub`, HALF_UP 2dp | **fixed 2026-12-06:** one constant `CustomerOrder.SUBSCRIBE_DISCOUNT_RATE`, exposed via `GET /site/config`, storefront reads it with shipped fallback |
| "You saved ₹X" | CheckoutView | order `discountTotal` | server | server-computed ✓ |
| Loyalty points earned | CheckoutView | order `loyalty.earned` | server | server-computed ✓ |
| Ratings average/count | cards, PDP | `/shop/reviews` summary | server aggregate | server-computed ✓ |

### Why this rule, with sources

- **E.F. Codd — "A Relational Model of Data for Large Shared Data Banks"
  (CACM, 1970).** The founding argument against storing derivable values:
  every duplicated derived fact is an *update anomaly* waiting to happen.
  Three copies of "10%" is the same anomaly in code form — and one of the
  three (the checkout text) cannot even be caught by a compiler.
- **Hunt & Thomas — *The Pragmatic Programmer* (1999), DRY:** "every piece
  of knowledge must have a single, unambiguous, authoritative
  representation." The charge computation is that representation; the UI
  is a projection of it.
- **Baymard Institute — checkout usability research (ongoing, 2024–2026
  roundups):** unexpected or inconsistent costs at checkout are among the
  top documented abandonment causes (~18% of abandoning shoppers cite
  unexpected costs). A Subscribe & Save row promising 10% while the backend
  charges 8% is exactly that failure, manufactured in-house.
- **NN/g — Jakob Nielsen, "Trustworthiness in Web Design" (2016):** price
  inconsistency between pages is a named trust-killer; consistency is
  cheapest when it is structural (one source) rather than editorial
  (remembering to update three files).
- **Practitioner: Shopify/Stripe checkout architecture** — the display
  price is always a projection of the charge object (Stripe's
  `amount_total` doctrine: "display what you will charge, from the object
  that charges it"). Amazon's Subscribe & Save shows the discount from the
  subscription offer entity, not from page copy.
- **Rounding is part of the contract:** the backend rounds HALF_UP at 2dp
  *after* multiplying (BigDecimal), the PDP preview rounds the same way;
  the preview is explicitly an estimate and the cart is authoritative —
  the same "estimate vs. charge" split Stripe documents for tax previews.

### Enforcement

1. `GET /site/config` is the single public channel for business parameters
   (today: `subscribeDiscountPct`; future: loyalty multipliers, free-
   shipping threshold — add there, never as client constants).
2. Content blocks (ADR-0038) may not carry numeric business parameters —
   prose only. The Advanced editor is not an exception: a discount typed
   into a JSON block is a bug, not a feature.
3. New storefront numbers must answer in code review: "which backend field
   is this derived from?" — if none, it needs one before it ships.
