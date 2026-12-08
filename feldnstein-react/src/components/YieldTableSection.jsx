import { useEffect, useState } from 'react'
import Reveal from './Reveal'
import { useSectionHead } from '../context/ContentContext'

// ADR-0044: industry-reference ranges (kg of raw seed per 1 litre of oil),
// supplied by the owner. Batch-specific verified figures are a separate,
// admin-approved claim (ADR-0041) and appear on PDPs — not here.
const OILS = [
  { name: 'Groundnut', refined: '2.1–2.3', coldPressed: '2.5–2.9', gaanuga: '3.0–3.5' },
  { name: 'Mustard', refined: '2.4–2.7', coldPressed: '2.8–3.3', gaanuga: '3.3–3.8' },
  { name: 'Sunflower', refined: '2.1–2.4', coldPressed: '2.5–3.0', gaanuga: '3.0–3.5' },
  { name: 'White Sesame', refined: '2.0–2.3', coldPressed: '2.4–2.8', gaanuga: '2.8–3.3' },
  { name: 'Black Sesame', refined: '2.0–2.3', coldPressed: '2.4–2.8', gaanuga: '2.8–3.3' },
  { name: 'Coconut (Copra)', refined: '1.4–1.6', coldPressed: '1.7–2.0', gaanuga: '2.0–2.3' },
  { name: 'Black Cumin (Nigella)', refined: '2.5–3.0', coldPressed: '3.0–3.5', gaanuga: '3.5–4.0' },
]

const MOBILE_QUERY = '(max-width: 767px)'

function MobileYieldCards() {
  return (
    <div className="grid gap-4" data-testid="yield-cards">
      {OILS.map(oil => (
        <div key={oil.name} className="rounded-2xl bg-white border border-brand-border p-5">
          <h3 className="font-serif text-lg font-bold text-brand-forest mb-3">{oil.name}</h3>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-brand-subtle">Refined oil</dt>
              <dd className="font-semibold text-brand-ink tabular-nums">{oil.refined} kg</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-brand-subtle">Cold-pressed</dt>
              <dd className="font-semibold text-brand-ink tabular-nums">{oil.coldPressed} kg</dd>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-forest/5 border border-brand-forest/20 px-3 py-2">
              <dt className="font-semibold text-brand-forest">Bull-pressed Gaanuga</dt>
              <dd className="font-bold text-brand-forest tabular-nums">{oil.gaanuga} kg</dd>
            </div>
          </dl>
        </div>
      ))}
    </div>
  )
}

export default function YieldTableSection() {
  const head = useSectionHead('yield')
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches)

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = (e) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <section id="yield" className="py-20 lg:py-24 bg-brand-warmCard border-y border-brand-border">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <Reveal className="section-head">
          <div className="hairline-rule"></div>
          <div className="section-label"><span className="material-symbols-outlined text-sm">scale</span> {head?.label ?? 'Honest Economics'}</div>
          <h2 className="section-title">{head?.title ?? 'What It Takes to Press One Litre'}</h2>
          <p className="section-sub">{head?.sub ?? 'Kilograms of raw seed required per litre of edible oil — by extraction method. Slow bull-pressing yields the least oil per kilogram, and that gap is exactly what you are paying for.'}</p>
        </Reveal>

        {isMobile ? (
          <MobileYieldCards />
        ) : (
          <Reveal className="rounded-2xl border border-brand-border bg-white overflow-hidden">
            <table className="w-full text-sm" data-testid="yield-table">
              <caption className="sr-only">Raw material (kg) required to produce 1 litre of edible oil, by extraction method</caption>
              <thead>
                <tr className="bg-brand-forest text-white text-left">
                  <th scope="col" className="px-5 py-3.5 font-serif text-base font-bold">Oil Type</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Refined Oil</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Cold-Pressed</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold bg-brand-forestDark">Bull-Pressed Gaanuga</th>
                </tr>
              </thead>
              <tbody>
                {OILS.map((oil, i) => (
                  <tr key={oil.name} className={i % 2 === 1 ? 'bg-brand-warmCard/50' : 'bg-white'}>
                    <th scope="row" className="px-5 py-3.5 text-left font-serif font-bold text-brand-forest">{oil.name}</th>
                    <td className="px-5 py-3.5 tabular-nums text-brand-ink">{oil.refined} kg</td>
                    <td className="px-5 py-3.5 tabular-nums text-brand-ink">{oil.coldPressed} kg</td>
                    <td className="px-5 py-3.5 tabular-nums font-bold text-brand-forest bg-brand-forest/5">{oil.gaanuga} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        )}

        <Reveal className="mt-6 flex flex-col sm:flex-row items-start sm:items-center gap-2 text-xs text-brand-subtle">
          <span className="material-symbols-outlined text-base text-brand-ochre shrink-0">verified</span>
          <p>
            Industry-reference ranges, not marketing figures. Every batch we press is recorded seed-to-bottle,
            and each batch's verified yield is published on its product page only after admin sign-off.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
