import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { OILS, fmt, deltaVsRefined } from '../data/oilYields'

// ADR-0046: infinite looping swipe carousel for the yield cards on mobile.
// Scroll-snap track padded with clones of the last and first cards; landing
// on a clone is instantly re-based to the real slide (content identical, so
// the jump is invisible). No autoplay — the loop removes the dead-end, it
// does not move on its own (NN/g: auto-advancing carousels hurt reading and
// accessibility).

function YieldCard({ oil }) {
  return (
    <div className="h-full rounded-2xl bg-white border border-brand-border p-5">
      <h3 className="font-serif text-lg font-bold text-brand-forest mb-3">{oil.name}</h3>
      {/* dl rule from the axe contract: dt/dd sit at most one div level deep. */}
      <dl className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-brand-subtle">Refined oil</dt>
          <dd className="font-semibold text-brand-ink tabular-nums">{fmt(oil.refined)} kg</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-brand-subtle">Cold-pressed</dt>
          <dd className="font-semibold text-brand-ink tabular-nums">{fmt(oil.coldPressed)} kg</dd>
        </div>
        <div className="rounded-xl bg-brand-forest/5 border border-brand-forest/20 px-3 py-2">
          <dt className="font-semibold text-brand-forest">Bull-Pressed Gaanuga</dt>
          <dd className="font-bold text-brand-forest tabular-nums">
            {fmt(oil.gaanuga)} kg
            <span className="block text-[0.6875rem] font-semibold text-brand-forest/80 mt-0.5">{deltaVsRefined(oil)}</span>
          </dd>
        </div>
      </dl>
    </div>
  )
}

export default function YieldCardsCarousel() {
  const trackRef = useRef(null)
  const [index, setIndex] = useState(0)
  const reduced = usePrefersReducedMotion()
  const count = OILS.length
  // [clone(last), ...real, clone(first)]
  const slides = [OILS[count - 1], ...OILS, OILS[0]]
  const settleTimer = useRef(null)

  const slideW = useCallback(
    () => trackRef.current?.firstElementChild?.getBoundingClientRect().width ?? 0,
    [],
  )

  // Start on the real first card (virtual position 1 in the padded track).
  useEffect(() => {
    const track = trackRef.current
    if (track) track.scrollLeft = slideW()
  }, [slideW])

  const correct = useCallback((virtual) => {
    const track = trackRef.current
    if (!track) return
    const w = slideW()
    if (virtual <= 0) {
      track.scrollLeft = count * w
      setIndex(count - 1)
    } else if (virtual >= count + 1) {
      track.scrollLeft = w
      setIndex(0)
    } else {
      setIndex(virtual - 1)
    }
  }, [count, slideW])

  const onScroll = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const w = slideW()
    if (!w) return
    const virtual = Math.round(track.scrollLeft / w)
    if (virtual <= 0 || virtual >= count + 1) {
      // Sitting on a clone (scrollLeft clamps at the track edges, so this
      // only fires once the swipe has actually landed there).
      correct(virtual)
      return
    }
    setIndex(virtual - 1)
    // Final correction after the swipe settles — covers snap timing variance.
    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => correct(Math.round(track.scrollLeft / slideW())), 120)
  }, [correct, count, slideW])

  useEffect(() => () => clearTimeout(settleTimer.current), [])

  const scrollVirtual = useCallback((v) => {
    const track = trackRef.current
    if (!track) return
    track.scrollTo({ left: v * slideW(), behavior: reduced ? 'auto' : 'smooth' })
  }, [reduced, slideW])

  // Looping arrows: from the last card, one more step lands on the first
  // clone and re-bases; from the first, back lands on the last clone.
  const prev = () => scrollVirtual(index === 0 ? 0 : index)
  const next = () => scrollVirtual(index === count - 1 ? count + 1 : index + 2)
  const goTo = (i) => scrollVirtual(i + 1)

  const arrowClass = 'w-10 h-10 rounded-full border border-brand-border text-brand-forest flex items-center justify-center hover:bg-brand-warmCard transition-colors'

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-4">
        <span className="text-[0.6875rem] font-bold uppercase tracking-widest text-brand-subtle" aria-live="polite">
          Oil {index + 1} of {count}
        </span>
        <div className="flex items-center gap-2">
          <button onClick={prev} aria-label="Previous oil" className={arrowClass}>
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <button onClick={next} aria-label="Next oil" className={arrowClass}>
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Seed required per oil — swipe or use arrow keys"
        className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [touch-action:pan-y]"
      >
        {slides.map((oil, i) => (
          <article
            key={`${oil.name}-${i}`}
            className="w-full flex-none snap-center"
            aria-label={oil.name}
            aria-hidden={i === 0 || i === count + 1 ? 'true' : undefined}
          >
            <YieldCard oil={oil} />
          </article>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5">
        {OILS.map((oil, i) => (
          <button
            key={oil.name}
            onClick={() => goTo(i)}
            aria-label={`Go to ${oil.name}`}
            aria-current={i === index}
            /* 40px hit area around the small visual dot — the target is the
               button, not the ink (same Fitts rationale as ADR-era dots). */
            className="w-10 h-10 flex items-center justify-center"
          >
            <span className={`block rounded-full transition-all ${i === index ? 'w-6 h-1.5 bg-brand-forest' : 'w-1.5 h-1.5 bg-brand-border'}`}></span>
          </button>
        ))}
      </div>
    </div>
  )
}
