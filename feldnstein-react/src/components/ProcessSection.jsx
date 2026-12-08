import { useRef, useState } from 'react'
import Reveal from './Reveal'
import AmbientVideo from './AmbientVideo'
import { assetUrl } from '../api/shopApi'
import { useLanguage } from '../context/LanguageContext'
import { useContent, useSectionHead } from '../context/ContentContext'

const STEP_CARDS = [
  {
    id: 1,
    num: '01',
    media: { type: 'img', src: assetUrl('/assets/img/img-06.jpg'), alt: 'Heirloom Seeds Sun-Drying on Guntur Terraces' },
    phase: 'Phase 01',
    icon: 'solar_power',
    tag: 'Guntur Terraces',
    tagHighlight: false,
    title: 'Sourcing & Sun-Drying',
    body: 'Single-origin heirloom seeds hand-sorted and dried under natural sunlight. Zero chemical fumigation or pesticides.',
    footerIcon: 'check_circle',
    footer: 'Heirloom Pods',
    footerNote: 'Zero Chemicals',
  },
  {
    id: 2,
    num: '02',
    media: {
      type: 'video',
      src: assetUrl('/assets/video/process-press.mp4'),
      poster: assetUrl('/assets/img/img-07.png'),
      alt: 'Traditional Monolithic Stone Gaanuga Mill Press',
      aria: 'Bulls circling the traditional stone gaanuga mill press',
    },
    phase: 'Phase 02',
    icon: 'cyclone',
    tag: 'Gir Bull Churn',
    tagHighlight: true,
    ribbon: 'Core Pillar',
    title: '3 RPM Bull Pressing',
    body: 'Monolithic granite pestle turned slowly at 3 RPM. Cold crushing strictly caps heat below 38°C to keep enzymes intact.',
    footerIcon: 'thermostat',
    footer: '<38°C Friction Heat',
    footerNote: 'Active Enzymes',
  },
  {
    id: 3,
    num: '03',
    media: { type: 'img', src: assetUrl('/assets/img/img-08.jpg'), alt: '48-Hour Gravity Sedimentation Settling' },
    phase: 'Phase 03',
    icon: 'hourglass_empty',
    tag: '48-Hr Settling',
    tagHighlight: false,
    title: 'Natural Settling',
    body: 'Fresh raw oil rests in food-grade steel vats. Natural gravity clarifies without micro-filters, deodorizers, or bleaching clays.',
    footerIcon: 'filter_vintage',
    footer: 'Zero Micro-Filters',
    footerNote: '100% Raw Clarity',
  },
  {
    id: 4,
    num: '04',
    media: {
      type: 'video',
      src: assetUrl('/assets/video/process-pour.mp4'),
      poster: assetUrl('/assets/img/img-09.jpg'),
      alt: 'Amber Glass Apothecary Bottling',
      aria: 'Fresh-pressed golden oil pouring into a steel settling bowl',
    },
    phase: 'Phase 04',
    icon: 'shield',
    tag: 'Apothecary Grade',
    tagHighlight: false,
    title: 'Amber Glass Bottling',
    body: 'Hand-decanted into UV-protective pharmaceutical amber glass to prevent oxidation and eradicate microplastic leaching.',
    footerIcon: 'sanitizer',
    footer: '100% UV Barrier',
    footerNote: 'Plastic-Free',
  },
]

const STEP_SHORT_KEYS = ['step.sourcing', 'step.press', 'step.settling', 'step.bottling']

function StepCard({ card, anchorId }) {
  return (
    <Reveal
      as="article"
      id={anchorId}
      className="scroll-mt-24 rounded-2xl bg-white border border-brand-border lg:p-5 p-6 flex flex-col justify-between card-lift card-img-zoom overflow-hidden relative h-full"
    >
      {card.ribbon && (
        <span className="absolute top-0 right-0 bg-brand-forest text-white text-[0.625rem] font-bold uppercase tracking-wider px-3.5 py-1 rounded-bl-xl z-10 shadow-sm">{card.ribbon}</span>
      )}
      <div>
        <div className="relative w-full h-56 lg:h-44 rounded-xl bg-brand-warmCard overflow-hidden mb-5 border border-brand-border/60 flex items-center justify-center">
          {card.media.type === 'video' ? (
            <AmbientVideo
              className="ambient-video w-full h-full object-cover"
              src={card.media.src}
              poster={card.media.poster}
              ariaLabel={card.media.aria}
              lazy
            />
          ) : (
            <img loading="lazy" src={card.media.src} alt={card.media.alt} className="w-full h-full object-cover transition-transform duration-700" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
          <span className="absolute top-3 left-3 bg-brand-forest/90 backdrop-blur-md text-white text-[0.625rem] font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-white/10 shadow-sm">{card.phase}</span>
          <span className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md text-brand-forest flex items-center justify-center shadow-md">
            <span className={`material-symbols-outlined text-lg ${card.tagHighlight ? 'text-brand-forest' : 'text-brand-ochre'}`}>{card.icon}</span>
          </span>
        </div>
        <div className="flex items-center justify-between mb-2">
          <span className="font-serif text-3xl font-bold text-brand-ochre leading-none">{card.num}</span>
          <span className={`text-[0.6875rem] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
            card.tagHighlight
              ? 'text-brand-forestDark bg-brand-ochre/20 border-brand-ochre/30'
              : 'text-brand-subtle bg-brand-warmCard border-brand-border/60'
          }`}>{card.tag}</span>
        </div>
        <h3 className="font-serif text-xl font-bold text-brand-forest mb-2.5 leading-snug">{card.title}</h3>
        <p className="text-xs sm:text-sm text-brand-subtle leading-relaxed mb-4">{card.body}</p>
      </div>
      <div className="pt-4 border-t border-brand-border/60 flex items-center justify-between text-[0.6875rem] font-semibold text-brand-forest">
        <span className="inline-flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm text-brand-ochre">{card.footerIcon}</span>
          {card.footer}
        </span>
        <span className="text-brand-subtle font-normal">{card.footerNote}</span>
      </div>
    </Reveal>
  )
}

export default function ProcessSection() {
  const { t, lang } = useLanguage()
  const head = useSectionHead('process')
  // ADR-0038: per-step copy overrides ({steps: {"1": {short,title,body}}}),
  // English only — the Telugu step names stay dictionary-owned (ADR-0029).
  const { processCopy } = useContent()
  const stepOv = (id) => (lang === 'en' ? processCopy?.steps?.[String(id)] : null) ?? null
  const [activeStep, setActiveStep] = useState(0)
  const trackRef = useRef(null)

  // Mobile carousel index tracking — the rail is the segregated navigator,
  // so it must reflect where the swipe has landed.
  const onTrackScroll = () => {
    const track = trackRef.current
    if (!track) return
    const card = track.querySelector('[data-step-card]')
    if (!card) return
    const step = Math.round(track.scrollLeft / (card.offsetWidth + 16))
    setActiveStep(Math.max(0, Math.min(STEP_CARDS.length - 1, step)))
  }

  const goStep = i => {
    setActiveStep(i)
    const track = trackRef.current
    if (track && window.matchMedia('(max-width: 1023px)').matches) {
      const card = track.querySelectorAll('[data-step-card]')[i]
      card?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    } else {
      document.getElementById(`process-step-${STEP_CARDS[i].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  const cards = STEP_CARDS.map(c => {
    const ov = stepOv(c.id)
    return ov ? { ...c, title: ov.title ?? c.title, body: ov.body ?? c.body } : c
  })

  return (
    <section id="process" className="viewport-section py-20 lg:py-24 bg-white border-y border-brand-border">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <Reveal className="section-head">
          <div className="hairline-rule"></div>
          <div className="section-label"><span className="material-symbols-outlined text-sm">history_edu</span> {head?.label ?? t('section.process')}</div>
          <h2 className="section-title">{head?.title ?? t('process.title')}</h2>
          <p className="section-sub">{head?.sub ?? t('process.sub')}</p>
        </Reveal>

        {/* Step segregation rail (ADR-0031 grammar extended): each preparation
            phase as an icon mark + label + active underline; on mobile it is
            the carousel's navigator, on desktop a quick-jump to the grid. */}
        <div className="flex justify-start lg:justify-center gap-5 sm:gap-9 mb-8 lg:mb-6 overflow-x-auto pb-2 px-1" data-testid="step-rail" role="tablist" aria-label="Preparation steps">
          {cards.map((card, i) => {
            const active = activeStep === i
            return (
              <button
                key={card.id}
                role="tab"
                aria-selected={active}
                data-testid={`rail-step-${card.id}`}
                className="flex flex-col items-center gap-2 shrink-0"
                onClick={() => goStep(i)}
              >
                <span className={`w-14 h-14 rounded-full border flex items-center justify-center transition-colors ${active ? 'border-brand-forest bg-brand-forest/5' : 'border-brand-border bg-white'}`}>
                  <span className={`material-symbols-outlined text-xl ${active ? 'text-brand-forest' : 'text-brand-ochre'}`}>{card.icon}</span>
                </span>
                <span className={`text-[0.6875rem] font-bold uppercase tracking-wide whitespace-nowrap ${active ? 'text-brand-forest' : 'text-brand-subtle'}`}>
                  <span className="mr-1 text-brand-ochreInk">{card.num}</span>{stepOv(card.id)?.short ?? t(STEP_SHORT_KEYS[i])}
                </span>
                <span className={`h-0.5 w-8 rounded-full ${active ? 'bg-brand-forest' : 'bg-transparent'}`}></span>
              </button>
            )
          })}
        </div>

        {/* Mobile: swipeable snap carousel of the preparation steps.
            Desktop: the full grid — four cards fit, and a carousel would only
            add friction (NN/g: manual controls exist because content exceeds
            the viewport; here it doesn't). */}
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="lg:hidden flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 -mx-6 px-6"
          tabIndex={0} role="group" aria-label="Preparation steps — scroll horizontally"
          data-testid="step-carousel"
          role="region"
          aria-roledescription="carousel"
          aria-label="Preparation steps"
          style={{ scrollbarWidth: 'none' }}
        >
          {cards.map(card => (
            <div key={card.id} data-step-card className="w-[86%] sm:w-[58%] flex-none snap-center">
              <StepCard card={card} anchorId={undefined} />
            </div>
          ))}
        </div>
        <div className="hidden lg:grid lg:grid-cols-4 gap-5">
          {cards.map(card => (
            <StepCard key={card.id} card={card} anchorId={`process-step-${card.id}`} />
          ))}
        </div>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href="#matrix" className="btn btn-primary">Explore Our 4-Step Process <span className="material-symbols-outlined text-base">arrow_forward</span></a>
          <a href="https://wa.me/919160098989?text=Hi%2C%20I%20would%20like%20to%20learn%20more%20about%20the%20Mothadaka%20mill%20process." target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><span className="material-symbols-outlined text-base text-brand-ochre">verified</span> Learn More About Our Process</a>
        </div>
      </div>
    </section>
  )
}
