import { useEffect, useState } from 'react'
import { products } from '../../data/products'

const MOBILE_QUERY = '(max-width: 767px)'

export interface ComparisonOil {
  id: string
  name: string
  hrefPrice?: string
  uses: string[]
  weather: string
  goodFor: string
  nutrients: string
  aroma: string
  flavour: string
}

/**
 * ComparisonTable — BUSINESS JOB: whole-catalog cross-sell. Turns "is THIS the
 * right oil?" into "which of OUR oils is right?" — the highest-value question
 * a PDP can answer, and the pattern that owns comparison-search SEO. Row
 * headers are sticky (wide-table scanning on mobile), the current product's
 * column is highlighted, and every column deep-links to that oil's PDP — the
 * table is navigation, not a dead end. Rendered only with 2+ oils.
 */
export default function ComparisonTable({ currentId, oils }: { currentId: string; oils: ComparisonOil[] }) {
  const highlight = currentId
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches)

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  if (!oils || oils.length < 2) return null

  /* Segregation at the comparison surface (ADR-0031 grammar): each column
     leads with the oil's own label-logo — the mark through which the oil is
     recognized — before its name is read. */
  const logoOf = (id: string) => products.find(p => p.id === id)?.logo ?? products.find(p => p.id === id)?.img

  const rows: { label: string; key: keyof ComparisonOil }[] = [
    { label: 'Best uses', key: 'uses' },
    { label: 'Suits weather', key: 'weather' },
    { label: 'Good for', key: 'goodFor' },
    { label: 'Nutrients (per serving)', key: 'nutrients' },
    { label: 'Aroma', key: 'aroma' },
    { label: 'Flavour', key: 'flavour' },
  ]
  const [first, ...rest] = [oils.find(o => o.id === highlight), ...oils.filter(o => o.id !== highlight)].filter(Boolean) as ComparisonOil[]

  return (
    <section className="mt-14" aria-labelledby="compare-heading" data-testid="comparison-table">
      <div className="hairline-rule" />
      <p className="section-label">Find Your Oil</p>
      <h2 id="compare-heading" className="section-title">Which <em>reserve</em> oil is yours?</h2>

      {/* ADR-0048: the segregation grammar from ADR-0044 — a 640px-min table
          cannot be read on a 390px viewport without hiding 300px of every
          row behind horizontal scroll. Desktop keeps the cross-column table;
          mobile gets one card per oil, attributes stacked vertically. */}
      {isMobile ? (
        <div className="mt-6 space-y-4" data-testid="comparison-cards">
          {[first, ...rest].map(o => (
            <article key={o.id} className={`rounded-2xl border bg-white p-5 ${o.id === highlight ? 'border-brand-forest ring-2 ring-brand-forest/25' : 'border-brand-border'}`}>
              <div className="flex items-center gap-3">
                <span className={`w-11 h-11 rounded-full border overflow-hidden shrink-0 ${o.id === highlight ? 'border-brand-forest' : 'border-brand-border'}`}>
                  <img src={logoOf(o.id)} alt="" className="w-full h-full object-cover" loading="lazy" />
                </span>
                <div>
                  <h3 className={`font-serif text-base font-bold ${o.id === highlight ? 'text-brand-forest' : 'text-brand-charcoal'}`}>
                    {o.name}
                    {o.id === highlight && <span className="ml-2 align-middle rounded-full bg-brand-forest/10 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wider text-brand-forest">This oil</span>}
                  </h3>
                  {o.id !== highlight && (
                    <a href={`#product/${o.id}`} className="inline-flex items-center min-h-[2.5rem] text-xs font-semibold text-brand-ochreInk underline-offset-2 hover:underline">View this oil →</a>
                  )}
                </div>
              </div>
              <dl className="mt-4 space-y-2.5 border-t border-brand-border/60 pt-4 text-xs">
                {rows.map(({ label, key }) => (
                  <div key={label}>
                    <dt className="font-bold uppercase tracking-wider text-brand-charcoal/75">{label}</dt>
                    <dd className="mt-0.5 leading-relaxed text-brand-charcoal/85">
                      {key === 'uses' ? (
                        <span className="flex flex-wrap gap-1">
                          {(o.uses as string[]).map(u => (
                            <span key={u} className="rounded-full bg-brand-warmCard border border-brand-border/70 px-2 py-0.5 text-[0.625rem] font-semibold">{u}</span>
                          ))}
                        </span>
                      ) : String(o[key])}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      ) : (
      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-border bg-white">
        <table className="w-full min-w-[40rem] text-xs">
          <thead>
            <tr className="border-b border-brand-border">
              <th scope="col" className="sticky left-0 bg-white text-left p-4 font-bold uppercase tracking-wider text-brand-charcoal/75 w-28">Attribute</th>
              {[first, ...rest].map(o => (
                <th key={o.id} scope="col" className={`p-4 text-left ${o.id === highlight ? 'bg-brand-forest/5' : ''}`}>
                  <a href={`#product/${o.id}`} className={`font-serif text-sm font-bold hover:underline inline-flex flex-col gap-1.5 min-h-[2.5rem] ${o.id === highlight ? 'text-brand-forest' : 'text-brand-charcoal'}`}>
                    <span className={`w-11 h-11 rounded-full border overflow-hidden ${o.id === highlight ? 'border-brand-forest ring-2 ring-brand-forest/25' : 'border-brand-border'}`}>
                      <img src={logoOf(o.id)} alt="" className="w-full h-full object-cover" loading="lazy" />
                    </span>
                    <span>{o.name}{o.id === highlight ? ' ·' : ''}</span>
                  </a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, key }) => (
              <tr key={label} className="border-b border-brand-border/60 last:border-0 align-top">
                <th scope="row" className="sticky left-0 bg-white p-4 text-left font-bold uppercase tracking-wider text-brand-charcoal/75">{label}</th>
                {[first, ...rest].map(o => (
                  <td key={o.id} className={`p-4 leading-relaxed text-brand-charcoal/85 ${o.id === highlight ? 'bg-brand-forest/5' : ''}`}>
                    {key === 'uses' ? (
                      <span className="flex flex-wrap gap-1">
                        {(o.uses as string[]).map(u => (
                          <span key={u} className="rounded-full bg-brand-warmCard border border-brand-border/70 px-2 py-0.5 text-[0.625rem] font-semibold">{u}</span>
                        ))}
                      </span>
                    ) : String(o[key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </section>
  )
}
