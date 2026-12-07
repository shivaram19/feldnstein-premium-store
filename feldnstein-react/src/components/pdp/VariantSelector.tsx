import { RadioGroup } from '../ui/radio-group'
import { inr } from '../../api/shopApi'

export interface VariantOption {
  variantId: number
  label: string
  sizeMl?: number
  price: number
  mrp?: number | null
  /** Live sellable units for this variant (ADR-0033); null = unknown (static fallback). */
  available?: number | null
}

const LOW_STOCK_THRESHOLD = 10

/**
 * VariantSelector — BUSINESS JOB: the PDP's most consequential interaction.
 * Radix RadioGroup gives full keyboard navigation and honest screen-reader
 * semantics; the per-litre normalizer makes size comparisons instant (the
 * shopper's real question is "which size is cheapest per litre?"). Stock
 * state rides ON the card (Baymard size-selector research): shoppers learn
 * "sold out" / "only N left" at browse time, not after committing.
 */
export default function VariantSelector({ options, value, onChange }: {
  options: VariantOption[]
  value: number | undefined
  onChange: (variantId: number) => void
}) {
  if (!options.length) return null
  return (
    <div className="mt-6">
      <span className="text-xs font-bold uppercase tracking-wider text-brand-charcoal/70">Select Variant</span>
      <RadioGroup
        id="variantGrid"
        aria-label="Select variant"
        // Three-or-fewer variants render as ONE equal-width row on every
        // viewport: the per-litre normalizer's job is side-by-side size
        // comparison, and a wrapped orphan card breaks that comparison
        // (measured 2026-12-07: mobile rendered 2+1 with the third card
        // stretched full-width). Four-plus variants fall back to the 2-col
        // grid with the orphan spanning its row.
        className={`mt-2 grid gap-2.5 sm:gap-3 ${options.length <= 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'}`}
        // Items carry string values — the bound value must be a string too,
        // or Radix never matches and no radio ever renders checked.
        value={value != null ? String(value) : undefined}
        onValueChange={v => onChange(Number(v))}
      >
        {options.map((s, i) => {
          const soldOut = s.available === 0
          const lowStock = s.available != null && s.available > 0 && s.available <= LOW_STOCK_THRESHOLD
          const stockNote = soldOut ? ', sold out' : lowStock ? `, only ${s.available} left` : ''
          return (
          // onFocus selects: WAI-ARIA radio groups check the item focus lands
          // on (arrow keys move focus between items). Radix 1.5.1's internal
          // focus→click bridge loses the keydown-flag race, so arrows moved
          // focus without checking; selection-follows-focus restores the pattern.
          <RadioGroup.Item
            key={s.variantId}
            value={String(s.variantId)}
            disabled={soldOut}
            // 2-col fallback only: odd count on THAT grid leaves a half-width
            // orphan, which spans its row instead (alignment grid).
            className={`p-2 sm:p-3 ${options.length > 3 && options.length % 2 === 1 && i === options.length - 1 ? 'col-span-2 sm:col-span-1' : ''} ${soldOut ? 'opacity-60 cursor-not-allowed' : ''}`}
            aria-label={`${s.label ?? `${s.sizeMl} ml`}, ${s.price} rupees${stockNote}`}
            onFocus={() => onChange(s.variantId)}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="block text-xs font-semibold text-brand-charcoal">{s.label ?? `${s.sizeMl} ml`}</span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-brand-forest/40 transition-colors group-data-[state=checked]:border-brand-forest group-data-[state=checked]:bg-brand-forest group-data-[state=checked]:[background-clip:content-box] group-data-[state=checked]:p-[3px]" aria-hidden="true" />
            </span>
            <span className="mt-1 flex items-baseline gap-1.5 flex-wrap">
              <span className="font-serif text-lg font-bold text-brand-forest">{inr(s.price)}</span>
              {s.sizeMl ? <span className="text-[0.625rem] text-brand-charcoal/80">₹{Math.round(s.price / (s.sizeMl / 1000))}/L</span> : null}
            </span>
            {soldOut
              ? <span className="block text-[0.625rem] font-bold uppercase tracking-wide text-brand-charcoal/75">Sold out</span>
              : lowStock
                ? <span className="block text-[0.625rem] font-bold uppercase tracking-wide text-brand-rust">Only {s.available} left</span>
                : s.mrp && s.mrp > s.price
                  ? <span className="block text-[0.6875rem] text-brand-charcoal/75 line-through">MRP {inr(s.mrp)}</span>
                  : null}
          </RadioGroup.Item>
          )
        })}
      </RadioGroup>
    </div>
  )
}
