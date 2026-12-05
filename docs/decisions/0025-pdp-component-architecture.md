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
- 2026-12-03 (PDP controls audit — two live bugs found and fixed):
  (1) VariantSelector bound Radix `RadioGroup value` as a NUMBER while items
  carried STRING values — strict comparison never matched, so no radio ever
  rendered checked (aria-checked always false, dot never filled, roving
  tabindex dead) even though onChange fired and prices updated. Bound value
  is now stringified. (2) `PUT /shop/cart/subscription` 400'd ("cart not
  found") when toggled before the first add-to-cart — the Subscribe & Save
  switch was silently stuck off on a fresh PDP. The endpoint now uses the
  same resolve-or-create convention as `/cart/add` (ShopResourceTest covers
  it). Verified headless: default variant checked, selection moves, switch
  200s, cart carries `subscribe:true`.
- 2026-12-03 (Subscribe & Save switch felt dead — optimistic toggle):
  the switch was rendered purely from server cart state with a silent
  `.catch(() => undefined)`, so while the backend was unreachable or
  cold-starting (Render free tier: >90s with zero bytes on the wire,
  confirmed by curl + headless probe) a tap produced no visual change and
  no error — indistinguishable from broken. Three fixes: (1)
  `CartContext.setSubscribe` now flips the flag optimistically, reconciles
  with the server cart on success, and reverts with an explanatory toast
  on failure; (2) the row's outer `onClick` and the Radix button's
  `onCheckedChange` both fired on a switch tap (click bubbling), issuing
  duplicate PUTs — the switch wrapper now stops propagation; (3) the row
  div's redundant `role="switch"` came off — the Radix button is the
  single switch control, per the Radix Switch docs pattern. Verified
  headless against the built bundle: healthy backend → checked at t+250ms,
  exactly one PUT, server cart `subscribe:true`; 2s-delayed backend →
  checked at t+250ms (optimistic) and stays; failed request → revert +
  toast, one PUT.
- 2026-12-03 (variant radios — click verified, arrow-key selection restored):
  headless re-audit of the variant RadioGroup confirmed the string-binding
  fix (default checked, click moves the dot, `data-state`/`aria-checked`
  track) but exposed a second gap: ArrowRight/Left moved roving focus
  WITHOUT checking the focused item — Radix 1.5.1's internal focus→click
  bridge loses the keydown-flag race (document-level keydown listener runs
  after React's synthetic dispatch, so `isArrowKeyPressedRef` is still false
  when `onFocus` fires). WAI-ARIA APG radio-group pattern requires selection
  to follow focus. Fix: `onFocus={() => onChange(variantId)}` on each Item —
  safe because roving tabindex means focus only moves within the group via
  arrow keys. Verified: ArrowRight now moves AND checks (Space unchanged),
  click path unaffected.
- 2026-12-03 (variant cards carry stock truth — Baymard-backed):
  research pass ([Baymard size-selector testing](https://baymard.com/research-articles/use-buttons-for-size-selection),
  WAI-ARIA APG radio-group, WCAG 2.5.8/4.1.3) against the live component
  found four gaps, all fixed: (1) stock state now rides ON the card — the
  ADR-0033 catalog `available` per variant renders "Only N left" (≤10,
  brand-rust) or a disabled "Sold out" card, so shoppers learn availability
  at browse time instead of post-commit (Baymard's core finding: hidden
  stock state sets users up for disappointment); (2) the mobile 2+1 orphan
  (3 cards in a 2-col grid left a half-width straggler — measured 159px vs
  327px row) — the last card of an odd set now spans the row below `sm`;
  (3) headline price got `aria-live="polite"` so variant switches announce
  (WCAG 4.1.3); (4) the default selection now skips sold-out variants, and
  Add to Cart / Buy Now disable with "Sold out" when the chosen variant is
  out — no dead-end default, no post-click error. Card-level MRP yields its
  slot to the stock note when both compete (the headline PriceBlock still
  anchors MRP for the selection). Verified headless: scarcity in aria-label
  + visual, disabled card unselectable, first-oos default moves to 500ml,
  all-oos CTA reads "Sold out" disabled, orphan span 327px at 375w.
- 2026-12-03 ("JAR" glyph leak — icon-ligature integrity): the Perfect For
  panel's Pickling row rendered raw serif "JAR" over the label — the
  Material Symbols build Google serves for the project's css2 URL predates
  the `jar` icon, so the ligature never resolved and the fallback text
  leaked into the layout. Systematic scan of all 53 icon names used in the
  app (off-DOM span, natural width > 26px = unresolved) confirmed `jar` was
  the ONLY broken name. Fix: `jar` → `water_bottle` (closest container
  silhouette that the served font carries). Defense: smoke suite now
  measures every rendered icon span's ligature and fails on any future
  unresolved name — the bug class is caught at build time, not by the
  client's eye. Verified: all 4 rows icon-aligned at 1440w; suite green
  (36 checks).
- 2026-12-05 (height & viewport audit — every rule research-backed):
  full inventory of height/viewport CSS against current documentation
  (CSS Values L4 viewport units; [cssradar unit guidance](https://cssradar.com/blog/css-dvh-svh-lvh-viewport-units.html);
  NN/g "illusion of completeness" as summarized in [fold research roundups](https://github.com/modiqo/stranger-test/blob/main/skills/clarity-fold/references/fold-experts.md)
  and [St Andrews digital comms](https://digitalcommunications.wp.st-andrews.ac.uk/2020/09/21/scrolling-and-the-illusion-of-completeness/);
  WCAG 2.5.8 / Apple HIG 44pt / Material 48dp touch targets).
  MEASURED VIOLATION — false floor: hero bottom == viewport bottom exactly
  (mobile 813/812, desktop 901/900), ticker fully below fold, no mobile cue
  (NN/g: an exactly-filling hero suppresses scrolling; "a beautiful hero
  that fills the viewport exactly is a conversion bug"). Fixes:
  (1) hero floor now subtracts the next section's height —
  `calc(100svh-4rem-6.5rem)` mobile (clears 64px tab bar + shows 41px of
  the MOVING ticker: motion at the fold edge is the strongest directional
  cue), `calc(100svh-5rem-3.5rem)` desktop (55px peek + existing cue);
  (2) `[@media(max-height:720px)]:py-12` — spacing yields before signifiers
  do, so short phones (667px) keep the peek instead of the hero sliding
  under the tab bar; (3) unit correctness — `vh` is LARGEST-viewport per
  spec: QuickViewModal `max-h-[90vh]`→`90dvh` (modals must track chrome;
  90vh could clip under the URL bar), Gallery `82vh`→`82svh`, utility-page
  floors (Cart/Track/Checkout/Account 60–70vh) and PolicyView
  `min-h-screen`→`svh` equivalents (stable floors).
  RULES CONFIRMED CORRECT (citation, no change): hero `svh` base choice;
  14× `min-h-[40/44px]` touch targets (WCAG 2.5.8 AA ≥24px, HIG 44pt);
  tab bar `h-16` + `env(safe-area-inset-bottom)` (HIG); header 64/80→56/64
  shrink; floating actions `bottom-20` mobile (clear the 64px tab bar +
  16px gap) / `bottom-6` desktop; sticky ATC (Baymard mobile-PDP canon);
  `min-h` never `h` on text containers (content may grow — svh guidance).
  Verified headless: ticker peek 41px @375×812, 41px @375×667, 55px
  @1440×900; smoke ALL 36 CHECKS PASSED against the droplet backend.
