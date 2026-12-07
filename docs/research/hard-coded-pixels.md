# Hard-coded pixels — the research, and what we did about ours

Date: 2026-12-07. Question: is hard-coding pixels defensible, and what
does the research say? Short answer: px is defensible for *floors,
hairlines, and breakpoints*; it is a documented anti-pattern for
*font sizes and component dimensions*, because it freezes text against
the user's own scaling settings. We had 73 of the bad kind; now zero.

## The research landscape

1. **WCAG 2.x SC 1.4.4 "Resize Text" (Level AA, W3C)** — text must resize
   to 200% without loss of content or functionality. The recognized
   anti-pattern is exactly `font-size` in px: it ignores the browser's
   text-only scaling and minimum-font-size settings (the low-vision
   user's primary lever, distinct from page zoom). Every conformance
   guide (BOIA, Silktide, Curbcut, includia 2025–26 roundups) names
   px→rem/em conversion as the canonical remediation.
2. **Utopia — Trys Mudford & James Gilyead (Clearleft, 2019–2024)** —
   the practitioner's fluid-design system: type and space as `clamp()`
   interpolations *in rem*, never px. Mudford's own 2024 follow-up
   ("Utopia WCAG warnings") documents the subtle failure: `clamp()` with
   raw `vw` terms can *also* violate 1.4.4 because viewport units ignore
   root font size — the fix is rem-based bounds. Richard Rutter,
   "In defence of fluid typography" (Clagnut, 2025), is the same
   argument from the typography side.
3. **Constraint-based layout — the Cassowary algorithm (Badros, Borning
   & Stuckey, ACM TOCHI 2001)** — the academic foundation for "declare
   constraints, let the solver size things" (Apple Auto Layout is its
   most famous descendant). Hard pixels are the degenerate case: a
   constraint system with every variable pinned.
4. **Intrinsic Web Design — Jen Simmons (2018)** and ***Every Layout* —
   Heydon Pickering & Andy Bell (2019)** — the algorithmic-layout
   school: components size themselves from content and context
   (min/max/clamp, container queries) rather than from authored pixel
   coordinates. Jeremy Keith's "declarative constraints" framing is the
   same idea in resilience terms (cf. epistemic-map §3).
5. **W3C Design Tokens Community Group** — named, semantic values over
   raw numbers; a token called `tap-min` carrying `2.5rem` is a decision
   with a name, `40px` scattered 13 times is 13 unexamined copies (Codd
   again — epistemic-map §4).
6. **What px remains right for:** 1px hairlines (a physical-pixel
   concept), media-query breakpoints (MQ evaluation is root-size
   independent by spec, and em/rem MQs are their own contested
   literature), and *minimum* constraints — WCAG 2.5.8's 24px and our
   40px tap floors are floors by definition; the research objection is
   to px as a *fixed size*, not as a *minimum*.

## Our census (before → after)

| Class | Count | Verdict | Action |
|---|---|---|---|
| `text-[10/11px]` etc. (arbitrary px font sizes) | 73 across 31 files | WCAG 1.4.4 anti-pattern — frozen against user text scaling | → rem equivalents (`0.625rem`, `0.6875rem`…) — identical at the 16px default root, scales with user settings |
| Component dimensions (`w-[40px]`, `min-w-[184px]`, switch `w-[68px]`, container `max-w-[640px]`…) | 23 | same freeze class for layout | → rem (`2.5rem`, `11.5rem`, `4.25rem`, `40rem`…) |
| Tap-target floors (`min-h-[40px]`) | — | justified as *floors* (Fitts/WCAG 2.5.8) | kept, now in rem |
| 1px hairlines, breakpoints | — | correct domain for px | untouched |

## Verification (the loop, again)

- Build green; perception audit **contract satisfied** (all 45 checks —
  computed geometry identical at default root, so every measured value
  from the spatial doctrine holds).
- Smoke 37/37.
- **Direct 1.4.4 probe:** with the root font size raised to 24px (the
  user's 150% text-scale setting), microcopy measured 11px → **16.5px** —
  scaling respected. Pre-conversion it would have stayed 11px. This is
  the exact vector the criterion exists for.

## Standing rule (added to the perception doctrine)

New code: font sizes and component dimensions in rem (or the Tailwind
scale, which is rem-based); px only for hairlines, breakpoints, and
minimum floors — and a floor must say what it's a floor *for* in a
comment or contract entry. `clamp()`-based fluid type (Utopia pattern,
rem-bounded) is the sanctioned upgrade path if the type scale ever needs
to breathe between breakpoints; it is not required today (YAGNI — the
current scale is discrete by design).

## Sources

1. W3C, WCAG SC 1.4.4 Resize Text (2.0/2.1/2.2, Level AA) + conformance
   guides (BOIA; Silktide 2024; Curbcut 2026; includia 2025).
2. Mudford, T. & Gilyead, J. — Utopia fluid design system (utopia.fyi);
   Mudford, "Utopia WCAG warnings" (2024).
3. Rutter, R., "In defence of fluid typography", Clagnut, 2025.
4. Badros, G., Borning, A., Stuckey, P., "The Cassowary Linear
   Arithmetic Constraint Solving Algorithm", ACM TOCHI 8(4), 2001.
5. Simmons, J., "Intrinsic Web Design", 2018; Pickering, H. & Bell, A.,
   *Every Layout*, 2019; Keith, J., "Intrinsic Web Design" resilience
   talks.
6. W3C Design Tokens Community Group, format draft.
