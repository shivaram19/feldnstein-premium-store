# 0035. Storefront performance: icon-font subsetting, right-sized images, LCP hints

- Status: accepted

## Context

Research pass on documented web-performance practice ([Core Web Vitals
thresholds and techniques](https://rankture.com/blog/core-web-vitals-optimization-guide)
— LCP ≤ 2.5s, CLS ≤ 0.1, INP ≤ 200ms; [font subsetting](https://apurvkhare.com/articles/frontend/web-performance/font-optimization)
— the highest-leverage typography optimization, 50–90% payload cuts;
[resource hints](https://reeddynamic.com/blog/core-web-vitals-2025-optimization-guide.php)
— preload/fetchpriority for the LCP resource) applied to a measured audit of
the live DO deployment (375×812 headless, cache disabled):

| Evidence | Measurement |
|---|---|
| Material Symbols font (FULL variable font, no subset) | **4,029,180 bytes** — 5× the rest of the page combined |
| Same font subset to our 53 icon names (`icon_names` param) | **71,112 bytes** (−98.2%) |
| `logo-green.jpg` header/footer logo | 2002×1924px, 133KB — rendered at 40–44px |
| 4 oil-ingredient logos | 400×400, 116KB total — rendered ≤56px |
| `hero-cinematic-poster.jpg` (LCP element) | 1920×1080, 175KB, no preload/fetchpriority |
| Lab metrics (DO origin) | TTFB 107ms · LCP 2.4s · CLS 0.009 |
| Ambient videos (3.4MB total) | already interaction-gated (ADR-0025 AmbientVideo) — no action |

## Decision Drivers

- Payload is the lever with the best evidence-to-effort ratio: the icon font
  alone is 5× the rest of the page; images are the LCP path (§3.8: measured,
  not assumed).
- No new build tooling or dependencies — every change is a URL param, an
  ImageMagick invocation, or a `<link>` tag (two-way door, trivially
  revertible).
- The ADR-0025 smoke guard already enforces icon-ligature integrity, so a
  stale `icon_names` list fails loudly at build time, never in the client's
  browser.

## Considered Options

1. **Subset via Google `icon_names` param** — one-line URL change, Google
   serves a 71KB font built from the latest version; the ADR-0025 smoke
   guard (unresolved-ligature check) fails the build if a future icon is
   missing from the list. Chosen.
2. Self-host a pyftsubset build — full control, but adds a build tool,
   manual updates per icon, and loses Google's edge cache. Rejected (YAGNI).
3. JS code-splitting (139KB gz single bundle) — real but smaller win;
   deferred until field data shows INP/TTFB pressure (§3.8: don't optimize
   without measurement of need).

## Decision

1. `index.html`: Material Symbols URL gains `icon_names=<53 sorted names>`.
2. Right-size images in place (same paths, no code churn): `logo-green.jpg`
   → 256px q80; oil logos → 128px q80; hero poster → 1600w q78 progressive.
   `emblem.png` → recompressed.
3. LCP: `<link rel="preload" as="image" fetchpriority="high">` for the hero
   poster using a relative `./assets/...` href so both origins (Pages
   subpath, DO root) resolve correctly.

## Consequences

- Icon font payload −3.96MB (−98%); image payload ≈ −350KB; LCP resource
  discovers in `<head>` instead of after JS boot.
- New icons MUST be added to the `icon_names` list in `index.html` — the
  smoke suite's ligature check is the enforcement (fails loudly, never
  silently renders raw text again).
- Baseline for comparison recorded above; post-change numbers appended
  after verification.

## Verified results (2026-12-04, same probe before/after)

| Resource | Before | After | Δ |
|---|---|---|---|
| Material Symbols font | 4,029,180 B | **21,148 B** (84-icon subset) | −99.5% |
| logo-green.jpg (header/footer) | 133KB @2002px | 7.3KB @256px | −95% |
| 4 oil logos | 116KB | 14KB @128px | −88% |
| Hero poster (LCP) | 175KB jpg, no hint | 89KB webp, preloaded | −49% |
| emblem | 55KB png | 12.4KB webp | −78% |
| Poster fetches per load | 2 (dead `<img>` inside `<video>` also fetched) | 1 | −87KB |
| Page total (excl. cross-origin fonts) | 771KB / 20 req | 415KB / 20 req | −46% |
| LCP (lab, 375×812) | 2.4s | **0.86s** | −64% |
| CLS | 0.009 | 0.013 | within ≤0.1 budget |

Icon-list lesson: extracting icon names from source needed FOUR grep
patterns (class-adjacent text, `icon:` literals, `icon="..."` props,
bare-JSX-text lines like Select/accordion's `expand_more`) plus a runtime
resolution pass against the full font — 84 names total. The smoke suite's
ligature guard is the safety net: it caught the 5 names the first,
narrower extraction missed. Suite: ALL 36 CHECKS PASSED.
