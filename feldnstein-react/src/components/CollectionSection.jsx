import { useCallback, useEffect, useRef, useState } from 'react'
import Reveal from './Reveal'
import QuickViewModal from './QuickViewModal'
import AddToCart from './AddToCart'
import { useContent, useSectionHead } from '../context/ContentContext'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { inr, shopApi, assetUrl } from '../api/shopApi'
import { OIL_ID } from '../data/oilIds'

const CARD_WIDTH = 200

export default function CollectionSection() {
  const { t } = useLanguage()
  const { products } = useContent()
  const head = useSectionHead('collection')
  const { openProduct } = useCart()
  const [filter, setFilter] = useState('all')
  const [currentDot, setCurrentDot] = useState(0)
  const [pages, setPages] = useState(1)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(true)
  const [fadeL, setFadeL] = useState(false)
  const [fadeR, setFadeR] = useState(true)
  const [modalProduct, setModalProduct] = useState(null)
  const trackRef = useRef(null)

  // ADR-0030 move 1: live rating counts on the cards (Spiegel #7 — reviews at
  // the comparison surface). Cards render the row only when approved reviews
  // exist; a product with none shows nothing, never manufactured stars.
  const [ratings, setRatings] = useState({})
  useEffect(() => {
    let cancelled = false
    products.forEach(p => {
      const oilId = OIL_ID[p.id]
      if (!oilId) return
      shopApi
        .reviews(oilId)
        .then(s => { if (!cancelled && s.count > 0) setRatings(prev => ({ ...prev, [p.id]: s })) })
        .catch(() => { /* reviews are an enhancement — cards never fail on them */ })
    })
    return () => { cancelled = true }
  }, [products])

  const visibleCount = products.filter(
    p => filter === 'all' || p.id === filter
  ).length

  const onTrackScroll = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const max = track.scrollWidth - track.clientWidth
    // Honest carousel state (ADR-0022 follow-on): when everything fits, there is
    // one page and both arrows are disabled instead of silently doing nothing.
    if (max <= 0) {
      setPages(1)
      setCurrentDot(0)
      setAtStart(true)
      setAtEnd(true)
      setFadeL(false)
      setFadeR(false)
      return
    }
    const count = Math.ceil(track.scrollWidth / track.clientWidth)
    const idx = Math.min(count - 1, Math.round((track.scrollLeft / max) * (count - 1)))
    setPages(count)
    setCurrentDot(idx)
    setAtStart(track.scrollLeft <= 8)
    setAtEnd(track.scrollLeft >= max - 8)
    setFadeL(track.scrollLeft > 8)
    setFadeR(track.scrollLeft < max - 8)
  }, [])

  useEffect(() => {
    onTrackScroll()
  }, [onTrackScroll, filter, products])

  useEffect(() => {
    window.addEventListener('resize', onTrackScroll)
    return () => window.removeEventListener('resize', onTrackScroll)
  }, [onTrackScroll])

  const scrollCarousel = dir => {
    trackRef.current?.scrollBy({ left: dir * CARD_WIDTH, behavior: 'smooth' })
  }

  const applyFilter = category => {
    setFilter(category)
    const track = trackRef.current
    if (track) {
      track.scrollTo({ left: 0 })
      onTrackScroll()
    }
  }

  const openQuickView = (product, trigger) => {
    setModalProduct({ ...product, trigger })
  }

  // ADR-0033: honest live signals on the card. Batch pill states the newest
  // released batch (provenance inside the strip); scarcity pill appears only
  // when real sellable units are genuinely low — never manufactured urgency.
  const batchLabel = b => {
    if (!b?.pressDate) return null
    const d = new Date(b.pressDate + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    return `Pressed ${d} · ${b.batchCode}`
  }
  const totalAvailable = p => {
    const known = (p.sizes ?? []).filter(s => s.available != null)
    if (known.length === 0) return null
    return known.reduce((sum, s) => sum + s.available, 0)
  }

  return (
    <section id="collection" className="viewport-section py-2.5 lg:py-24 bg-white border-y border-brand-border">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <Reveal className="section-head">
          <div className="hairline-rule"></div>
          <div className="section-label">{head?.label ?? t('section.reserve')}</div>
          <h2 className="section-title">{head?.title ?? <>The <em>absolute</em> reserve collection</>}</h2>
          <p className="section-sub">{head?.sub ?? t('collection.sub')}</p>
        </Reveal>
        {/* Segregation rail (ADR-0031): logo-only anchors + active underline —
            recognition before reading (Treisman pre-attentive shapes; Paivio
            dual coding). Labels removed 2026-12-06: the label-logos carry the
            identity; names live in aria-labels for screen readers. */}
        <div
          className="flex justify-start sm:justify-center gap-5 sm:gap-9 mb-10 overflow-x-auto pb-2 px-1"
          data-testid="oil-rail"
          role="tablist"
          aria-label="Filter oils"
        >
          <button
            role="tab"
            aria-selected={filter === 'all'}
            aria-label="All oils"
            data-testid="rail-item-all"
            className="rail-item flex flex-col items-center gap-2 shrink-0"
            onClick={() => applyFilter('all')}
          >
            <span className={`rail-icon w-14 h-14 rounded-full border flex items-center justify-center overflow-hidden bg-white transition-colors ${filter === 'all' ? 'border-brand-forest' : 'border-brand-border'}`}>
              <img src={assetUrl('/assets/img/emblem.webp')} alt="" className="w-full h-full object-cover" />
            </span>
            <span className={`h-0.5 w-8 rounded-full ${filter === 'all' ? 'bg-brand-forest' : 'bg-transparent'}`}></span>
          </button>
          {products.map(p => {
            const active = filter === p.id
            return (
              <button
                key={p.id}
                role="tab"
                aria-selected={active}
                aria-label={p.name}
                data-testid={`rail-item-${p.id}`}
                className="rail-item flex flex-col items-center gap-2 shrink-0"
                onClick={() => applyFilter(p.id)}
              >
                <span className={`rail-icon w-14 h-14 rounded-full border overflow-hidden transition-colors ${active ? 'border-brand-forest ring-2 ring-brand-forest/30' : 'border-brand-border'}`}>
                  {/* The oil's own label-logo from the brand site (ADR-0031): the
                      mark through which the oil is recognized — not a generic crop. */}
                  <img src={p.logo ?? p.img} alt="" className="w-full h-full object-cover" loading="lazy" />
                </span>
                <span className={`h-0.5 w-8 rounded-full ${active ? 'bg-brand-forest' : 'bg-transparent'}`}></span>
              </button>
            )
          })}
        </div>
        <div className="relative">
          <div className={`carousel-fade carousel-fade-l ${fadeL ? 'show' : ''}`} aria-hidden="true"></div>
          <div className={`carousel-fade carousel-fade-r ${fadeR ? 'show' : ''}`} aria-hidden="true"></div>
          {/* Edge-mounted controls (ADR-0033, Amazon pattern): the affordance
              lives ON the strip where the eye is, not only below it. Desktop
              only — mobile's primary control is the swipe itself, with the
              bottom arrows row as its explicit affordance. */}
          <button
            onClick={() => scrollCarousel(-1)}
            aria-label="Previous products"
            disabled={atStart}
            data-testid="carousel-edge-prev"
            className="hidden lg:flex absolute -left-4 top-[38%] -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white border border-brand-border text-brand-forest items-center justify-center shadow-[0_8px_24px_-4px_rgba(24,78,50,0.12)] hover:bg-brand-warmCard transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-white"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <button
            onClick={() => scrollCarousel(1)}
            aria-label="Next products"
            disabled={atEnd}
            data-testid="carousel-edge-next"
            className="hidden lg:flex absolute -right-4 top-[38%] -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white border border-brand-border text-brand-forest items-center justify-center shadow-[0_8px_24px_-4px_rgba(24,78,50,0.12)] hover:bg-brand-warmCard transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-white"
          >
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
          <div
            ref={trackRef}
            onScroll={onTrackScroll}
            id="productCarousel"
            className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ochre rounded-2xl sm:justify-center"
            style={{ scrollbarWidth: 'none', scrollPadding: '0 16px' }}
            role="region"
            aria-roledescription="carousel"
            /* sm:justify-center balances the small tile row under the centered
               rail. Safe only while tiles fit without overflow at sm+ (≈6 tiles
               at 184px in the 7xl container); if the catalog outgrows that,
               drop the centering — centered flex scroll clips its start edge. */
            aria-label="Products"
            tabIndex={0}
            onKeyDown={e => {
              // Keyboard parity with the arrows (Slider Revolution accessibility
              // canon): focus the region, arrow through the shelf.
              if (e.key === 'ArrowRight') { e.preventDefault(); scrollCarousel(1) }
              if (e.key === 'ArrowLeft') { e.preventDefault(); scrollCarousel(-1) }
            }}
          >
            {products.map(product => {
              const show = filter === 'all' || product.id === filter
              return (
                <Reveal
                  as="article"
                  key={product.id}
                  className="product-item card-lift snap-start min-w-[168px] sm:min-w-[11.5rem] max-w-[11.5rem] flex flex-col"
                  style={{ display: show ? 'flex' : 'none' }}
                  data-category={product.category}
                >
                  {/* Compact tile (Blinkit/quick-commerce grammar; Baymard
                      product-list 2025: image-first scannability, consistent
                      ratio, visible price, one-tap add). Full commerce detail
                      lives one tap away on the PDP. */}
                  <button
                    className="product-card-link relative block w-full aspect-square rounded-2xl overflow-hidden bg-brand-warmCard border border-brand-border"
                    onClick={() => openProduct(product.id)}
                    aria-label={`View ${product.name}`}
                  >
                    <img loading="lazy" src={product.img} alt={product.name} className="w-full h-full object-cover" />
                    {product.badge && (
                      <span className="absolute top-2 left-2 text-[0.5625rem] font-bold uppercase tracking-wider bg-white/90 text-brand-forest rounded-full px-2 py-0.5">{product.badge}</span>
                    )}
                    {(batchLabel(product.currentBatch) || (totalAvailable(product) != null && totalAvailable(product) > 0 && totalAvailable(product) <= 10)) && (
                      <span className="absolute bottom-2 left-2 right-2 flex flex-wrap gap-1" data-testid="card-live-signals">
                        {batchLabel(product.currentBatch) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wide text-brand-forest">
                            <span className="material-symbols-outlined text-[0.625rem] text-brand-ochre" aria-hidden="true">history</span>
                            {batchLabel(product.currentBatch)}
                          </span>
                        )}
                        {totalAvailable(product) != null && totalAvailable(product) > 0 && totalAvailable(product) <= 10 && (
                          <span className="inline-flex items-center rounded-full bg-brand-rust/90 px-2 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wide text-white">
                            Only {totalAvailable(product)} left
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                  <button
                    className="product-card-link mt-1 text-left text-xs font-bold text-brand-forest leading-snug line-clamp-2 min-h-[2.5rem] flex items-center hover:text-brand-ochreDeep transition-colors"
                    onClick={() => openProduct(product.id)}
                  >
                    {product.name}
                  </button>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-sm font-bold text-brand-forest">{inr(product.price)}</span>
                    {ratings[product.id] && (
                      <a
                        href={`#product-${product.id}`}
                        onClick={e => { e.preventDefault(); openProduct(product.id) }}
                        className="inline-flex items-center gap-0.5 min-h-[2.5rem] px-1 -my-2.5 text-[0.625rem] font-semibold text-brand-charcoal/70"
                        data-testid="card-rating"
                        aria-label={`${Number(ratings[product.id].average).toFixed(1)} stars, ${ratings[product.id].count} reviews — view ${product.name}`}
                      >
                        ★ {Number(ratings[product.id].average).toFixed(1)} ({ratings[product.id].count})
                      </a>
                    )}
                  </div>
                  <div className="mt-2">
                    <AddToCart product={product} compact />
                  </div>
                  <button
                    className="quick-view-btn mt-0.5 text-[0.625rem] font-semibold text-brand-subtle hover:text-brand-ochreDeep transition-colors self-start min-h-[2.5rem] inline-flex items-center px-1 -my-1.5"
                    onClick={e => openQuickView(product, e.currentTarget)}
                  >
                    Quick view
                  </button>
                </Reveal>
              )
            })}
          </div>
        </div>
        <p id="filterEmpty" className={`${visibleCount > 0 ? 'hidden' : ''} text-center text-sm text-brand-charcoal/60 py-8`}>
          No products in this category yet.
        </p>
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            onClick={() => scrollCarousel(-1)}
            aria-label="Previous products"
            disabled={atStart}
            className="w-10 h-10 rounded-full border border-brand-border text-brand-forest flex items-center justify-center hover:bg-brand-warmCard transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div id="carouselDots" className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: pages }).map((_, i) => (
              <span
                key={i}
                className={`rounded-full transition-all ${
                  i === currentDot ? 'w-6 h-1.5 bg-brand-forest' : 'w-1.5 h-1.5 bg-brand-border'
                }`}
              ></span>
            ))}
          </div>
          <button
            onClick={() => scrollCarousel(1)}
            aria-label="Next products"
            disabled={atEnd}
            className="w-10 h-10 rounded-full border border-brand-border text-brand-forest flex items-center justify-center hover:bg-brand-warmCard transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          >
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>
      <QuickViewModal product={modalProduct} onClose={() => setModalProduct(null)} />
    </section>
  )
}
