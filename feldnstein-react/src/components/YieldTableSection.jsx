import { useEffect, useState } from 'react'
import Reveal from './Reveal'
import YieldCardsCarousel from './YieldCardsCarousel'
import { OILS, fmt, mid, deltaVsRefined } from '../data/oilYields'
import { useSectionHead } from '../context/ContentContext'

// ADR-0044: industry-reference ranges (kg of raw seed per 1 litre of oil),
// supplied by the owner. Batch-specific verified figures are a separate,
// admin-approved claim (ADR-0041) and appear on PDPs — not here.
const COLUMNS = [
  { key: 'refined', label: 'Refined Oil', bar: 'bg-brand-border', barStrong: false },
  { key: 'coldPressed', label: 'Cold-Pressed', bar: 'bg-brand-ochre/50', barStrong: false },
  { key: 'gaanuga', label: 'Bull-Pressed Gaanuga', bar: 'bg-brand-forest', barStrong: true },
]

// Single scale for all bars so lengths are comparable across the whole table
// (Cleveland & McGill 1984: length is judged accurately only on a common baseline/scale).
const MAX_MID = Math.max(...OILS.flatMap(o => COLUMNS.map(c => mid(o[c.key]))))
const barPct = range => Math.round((mid(range) / MAX_MID) * 100)

const MOBILE_QUERY = '(max-width: 767px)'

function CellValue({ oil, col, hoveredCol }) {
  const range = oil[col.key]
  const dim = hoveredCol && hoveredCol !== col.key
  return (
    <td
      className={`px-5 py-3 transition-colors duration-150 ${
        col.key === 'gaanuga' ? 'bg-brand-forest/5' : ''
      } ${hoveredCol === col.key ? (col.key === 'gaanuga' ? 'bg-brand-forest/15' : 'bg-brand-ochre/15') : ''} ${dim ? 'opacity-50' : 'opacity-100'}`}
    >
      <span className={`tabular-nums ${col.key === 'gaanuga' ? 'font-bold text-brand-forest' : 'text-brand-ink'}`}>
        {fmt(range)} kg
      </span>
      <span aria-hidden="true" className="mt-2 flex items-center gap-2">
        <span className="block h-1 flex-1 max-w-[10rem] rounded-full bg-brand-border/40 overflow-hidden">
          <span className={`block h-full rounded-full ${col.bar} ${col.barStrong ? '' : 'opacity-80'}`} style={{ width: `${barPct(range)}%` }}></span>
        </span>
        {col.key === 'gaanuga' && (
          <span className="shrink-0 text-[0.6875rem] font-semibold text-brand-forest/80">{deltaVsRefined(oil)}</span>
        )}
      </span>
    </td>
  )
}

export default function YieldTableSection() {
  const head = useSectionHead('yield')
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches)
  const [hoveredCol, setHoveredCol] = useState(null)

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = (e) => setIsMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <section id="yield" className="viewport-section py-2.5 lg:py-24 bg-brand-warmCard border-y border-brand-border">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 w-full">
        <Reveal className="section-head">
          <div className="hairline-rule"></div>
          <div className="section-label"><span className="material-symbols-outlined text-sm">scale</span> {head?.label ?? 'Honest Economics'}</div>
          <h2 className="section-title">{head?.title ?? 'What It Takes to Press One Litre'}</h2>
          <p className="section-sub">{head?.sub ?? 'Kilograms of raw seed required per litre of edible oil — by extraction method. Slow bull-pressing yields the least oil per kilogram, and that gap is exactly what you are paying for.'}</p>
        </Reveal>

        {isMobile ? (
          <YieldCardsCarousel />
        ) : (
          <Reveal className="rounded-2xl border border-brand-border bg-white overflow-hidden">
            <table
              className="w-full text-sm"
              data-testid="yield-table"
              onMouseLeave={() => setHoveredCol(null)}
            >
              <caption className="sr-only">Raw material (kg) required to produce 1 litre of edible oil, by extraction method</caption>
              <thead>
                <tr className="bg-brand-forest text-white text-left">
                  <th scope="col" className="px-5 py-3.5 font-serif text-base font-bold">Oil Type</th>
                  {COLUMNS.map(col => (
                    <th
                      key={col.key}
                      scope="col"
                      onMouseEnter={() => setHoveredCol(col.key)}
                      className={`px-5 py-3.5 font-semibold transition-colors duration-150 cursor-default ${col.key === 'gaanuga' ? 'bg-brand-forestDark' : ''} ${hoveredCol === col.key ? 'bg-white/10' : ''}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {OILS.map((oil, i) => (
                  <tr key={oil.name} className={`transition-colors duration-150 hover:bg-brand-forest/5 ${i % 2 === 1 ? 'bg-brand-warmCard/50' : 'bg-white'}`}>
                    <th scope="row" className="px-5 py-3.5 text-left font-serif font-bold text-brand-forest">{oil.name}</th>
                    {COLUMNS.map(col => (
                      <CellValue key={col.key} oil={oil} col={col} hoveredCol={hoveredCol} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        )}

        <Reveal className="mt-6 flex flex-col sm:flex-row items-start sm:items-center gap-2 text-xs text-brand-subtle">
          <span className="material-symbols-outlined text-base text-brand-ochre shrink-0">verified</span>
          <p>
            Bar length is proportional to the midpoint of each range, on one shared scale across all rows and columns.
            Every batch we press is recorded seed-to-bottle, and each batch's verified yield is published on its product
            page only after admin sign-off.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
