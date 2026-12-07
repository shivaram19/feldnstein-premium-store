import Switch from '../ui/switch'
import { inr } from '../../api/shopApi'
import { useContent } from '../../context/ContentContext'

/** Shipped fallback only — the live value comes from GET /site/config, the
 *  same backend constant that computes the charge (ADR-0038 derived-values
 *  rule: displayed math must be defined where it is charged). */
export const SUBSCRIBE_DISCOUNT_PERCENT = 10

/**
 * SubscribeSaveRow — BUSINESS JOB: the Amazon-style "Subscribe & Save" pattern
 * adapted to our Kitchen Reserve model: 10% off every recurring delivery,
 * double loyalty points, pause/modify/cancel over WhatsApp. The row sits
 * directly under the price block because that's where the shopper is already
 * doing price math. Terms are stated inline — no surprises at checkout: the
 * same flag rides the cart to the backend, which applies the real discount.
 */
export default function SubscribeSaveRow({ checked, onChange, price }: {
  checked: boolean
  onChange: (checked: boolean) => void
  price: number
}) {
  const { subscribeDiscountPct } = useContent()
  const pct = subscribeDiscountPct ?? SUBSCRIBE_DISCOUNT_PERCENT
  const discounted = Math.round(price * (1 - pct / 100) * 100) / 100
  return (
    <div
      onClick={() => onChange(!checked)}
      className={`mt-3 flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${checked ? 'border-brand-forest bg-brand-forest/5' : 'border-brand-border bg-white'}`}
      data-testid="subscribe-save"
    >
      {/* p-1/-m-1 wraps the 32px switch in a 40px thumb target (Fitts/WCAG 2.5.8).
          stopPropagation: the Radix button already toggles via onCheckedChange —
          without it the click bubbles to the row and fires a second, duplicate PUT. */}
      <span className="inline-flex p-1 -m-1" onClick={e => e.stopPropagation()}>
        <Switch checked={checked} onCheckedChange={onChange} ariaLabel={`Subscribe and save ${pct} percent`} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold text-brand-forest">
          Kitchen Reserve — Subscribe & Save
          <span className="ml-2 rounded-md bg-brand-ochre/20 px-1.5 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-brand-forest">
            Save {pct}%
          </span>
        </p>
        <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/70">
          {inr(discounted)} per recurring delivery instead of {inr(price)} · double loyalty points ·
          monthly or bi-weekly refill · pause, skip a delivery or change blends anytime on WhatsApp — no lock-in.
        </p>
        {/* First-90-day churn is the documented subscription killer
            (ADR-0030 move 2) — the no-lock-in line answers it at the toggle. */}
      </div>
    </div>
  )
}
