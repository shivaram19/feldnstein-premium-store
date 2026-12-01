# 0025. PDP component architecture — Radix primitives, custom components for the rest

- Status: accepted

## Context

The product detail page (PDP) was rebuilt from a component-level teardown of a
leading Indian D2C competitor's product page (Anveshan, Shopify; ~90 leaf
segments). The build must match that component granularity while staying inside
the existing storefront architecture: hand-rolled hash routing, Tailwind +
brand tokens, strict bundle discipline, no second design system (ADR-0022).

## Decision Drivers

- Accessibility is non-negotiable for commerce (keyboard nav, focus trapping,
  ARIA) — but writing it by hand for every interactive pattern is error-prone.
- Radix primitives are unstyled behavior-only components; styling them with our
  Tailwind tokens does NOT import a second design system (unlike shadcn/ui,
  rejected in ADR-0022 — that decision stands; this is a different layer).
- Every PDP component is a business decision: each maps to a conversion or
  trust job evidenced in the competitor teardown (USP chips = 3-second trust;
  price ladder = offer clarity; FAQ = objection handling + SEO; comparison
  table = whole-catalog cross-sell; sticky ATC = mobile conversion).

## Considered Options

1. **Radix primitives + hand-built custom components, brand-styled** — a11y
   handled by battle-tested primitives; custom pieces get Radix-level care
   (states, keyboard, focus, reduced-motion). **Chosen.**
2. Hand-rolled everything — full control, but we re-implement focus traps and
   roving tabindex for marginal benefit. Rejected.
3. shadcn/ui full adoption — pre-built design system that would fight our brand
   tokens; already rejected for the Select use-case in ADR-0022. Rejected.

## Decision

Adopt `@radix-ui/react-accordion`, `@radix-ui/react-dialog`,
`@radix-ui/react-radio-group`, `@radix-ui/react-separator`,
`radix-ui/react-visually-hidden` as the behavior layer for PDP interactions
(GalleryLightbox = Dialog, FAQ + product info = Accordion, VariantSelector =
RadioGroup). Build the non-Radix components by hand with the same rigor:
USPChips, PriceBlock (3-tier ladder + coupon badge), QuantityStepper,
StickyATCBar, ComparisonTable, OfferBadge. All styling uses existing brand
tokens; all animations respect `prefers-reduced-motion`; every component
documents its business job in its header comment. Options generated with AI
tooling; named human owner accountable (§6).

## Consequences

- Bundle grows by the five small Radix packages (~15–25KB gzipped total);
  monitored via build output.
- PDP test IDs (`detailPrice`, `detailQty`, `detailAddBtn`, `variantGrid`,
  `nutritionTable`, `productStory`…) are preserved — `smoke-test.mjs` and
  `scripts/ui-flow-tests.js` depend on them.
- Two-way door: Radix usage can expand to the rest of the storefront
  (Select.tsx from ADR-0022 could migrate onto RadioGroup/Select primitives)
  or be removed per-component without data-model changes.

## Amendments

- 2026-11-15: Footer decomposed into `src/components/footer/` segments
  (Brand / LinkGroup / Support / Bottom, Radix `Separator` for the divider)
  and footer "Policy & Info" links became real `#policy/<key>` destinations
  (PolicyView, FAQ on the Radix Accordion wrapper) — same Radix-primitives +
  brand-styling pattern applied beyond the PDP; one-way door avoided, no new
  dependencies.
- 2026-11-30 (footer information-value pass, NN/g Footers-101 canon): the
  raw WhatsApp number left the Support column — the channel is already owned
  by the WhatsAppFloat bubble (tap-to-chat with prefilled greeting beats a
  non-actionable number, one affordance per channel). Shop column links
  deep-link per oil (`#product/<id>`) instead of five labels sharing one
  `#collection` destination — footer links must each carry distinct link
  scent (NN/g: footer is the "last resort" navigation; Baymard: return +
  shipping links belong in the footer — already present in Policy & Info).
- 2026-11-30 (buy-box reorder + fold doctrine): the right-column segment
  order changed from [chips → price → subscribe → variants → CTA] to
  [price → variants → CTA → subscribe → chips]. Baymard's mobile-PDP canon:
  title → price → choose → act; persuasion layers reinforce *below* the
  action instead of gating it. Gallery capped at 330px + smaller thumbs on
  mobile, VariantSelector/PriceBlock compacted, sticky-bar Add button
  enlarged. The fold guarantee on mobile is the persistent StickyATCBar
  (verified visible at PDP open, scrollY=0) — a 375px viewport cannot show
  image + title + price + variants + CTA simultaneously without gutting the
  product's hero moment, so the bottom buy bar is the fold's buy action.
  Segregation-rail corollary: rail labels are `whitespace-nowrap` — one
  wrapped label breaks every anchor's silhouette in a horizontal scroller
  (found via the clipped coconut anchor).
- 2026-11-30 (hero section-fold): hero `min-h-[100svh]` →
  `min-h-[calc(100svh-4rem)] lg:min-h-[calc(100svh-5rem)]` — the sticky
  header (64px mobile / 80px desktop at rest) pushed the hero's bottom edge
  and scroll cue below the fold, so the section could never be seen whole.
  Mobile content column also outgrew the reduced height (`py-28` +
  stacked CTAs/chips = 771px), so mobile rhythm compacted (`py-20`,
  `mt-8/6/4` with `lg:` restoring desktop values) and the scroll cue is now
  `hidden lg:flex` — below 1024px the fixed tab bar would cover it. Same
  fold doctrine as the PDP: the entire section is the unit the eye
  analyses on open (alignment-audit finding, Ramotion consistency lens).
  Verified: whole hero incl. cue + caption in fold at 1440×900 and
  375×812 (1px = header border).
- 2026-11-30 (hero glance chips removed): the three trust chips under the
  hero CTAs (LAB-TESTED / BULL-DRIVEN / NO HEAT) duplicated facts already
  stated twice — the hero eyebrow and, after the ticker repositioning, the
  scrolling trust strip directly below the hero. One fact, one surface:
  the chips came out, freeing vertical air in the fold. PDP USP chips
  untouched (different job: 3-second trust at the buy box).
