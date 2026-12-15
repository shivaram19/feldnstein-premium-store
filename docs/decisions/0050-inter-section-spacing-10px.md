# 0050. Inter-Section Spacing: All Home Sections Drop to 10px Base Padding

- Status: accepted

## Context

ADR-0049 dropped the process section's mobile padding from 80px to 10px as
an owner directive. The owner then clarified the directive's target:
"space *between sections* is what I was talking about" — the 80px is not
per-section decoration, it is the inter-section gap: adjacent sections each
carry `py-20` (80px), so the visual space between any two sections on
mobile is ~160px (80 + 80). The process fix was the right change; its scope
was one section too narrow.

## Decision Drivers

- Owner directive: inter-section space comes down to the 10px standard.
- Adjacent sections have no margin between them — the gap IS the sum of
  neighboring paddings, so the only faithful lever is each section's
  base padding.
- Desktop is unaffected by this decision: every home section is
  viewport-fit (ADR-0045, min-height + centered), so base padding is
  visually dominated there; desktop keeps its `lg:` values.

## Considered Options

1. Set every home section's base padding to 10px (`py-2.5`), desktop
   untouched. — uniform, exactly the established standard; border-to-border
   gap becomes 5px, content clearance 10px each side.
2. Split the gap asymmetrically (pt-2.5 / pb-0). — exactly 10px between
   borders, but content sits flush against each section's bottom border;
   rejected as visually worse for the same instruction.
3. Reduce to a middle value (e.g. py-8). — contradicts the explicit 10px.
N. Leave the other sections at 80px — contradicts the clarified directive.

## Decision

Option 1. Collection, yield, matrix, subscription, testimonials move from
`py-20 lg:py-24` to `py-2.5 lg:py-24`; creed moves from
`py-20 sm:py-28 lg:py-36` to `py-2.5 lg:py-36` (its intermediate `sm:py-28`
tier is dropped so tablets get the same 10px standard). Process (ADR-0049)
already conforms. Sections remain visually delineated by their `border-y`
rules, which is what carries separation at this density.

## Consequences

- Easier: mobile home page sheds ~280px of dead space total; sections read
  as one continuous editorial flow rather than isolated islands.
- Harder: at 5px border gaps the section border rules carry all the
  delineation — if the owner later wants zero borders, separation will need
  rethinking.
- Reopen if: the dense rhythm measurably hurts section engagement depth
  (leading indicator per docs/outcomes/client-impact.md).
- Two-way door: class-value revert.
