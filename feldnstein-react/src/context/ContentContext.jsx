import { createContext, useContext, useEffect, useState } from 'react'
import { products as defaultProducts, categories as defaultCategories } from '../data/products'
import { testimonials as defaultTestimonials } from '../data/testimonials'
import { inr, assetUrl } from '../api/shopApi'
import { useLanguage } from './LanguageContext'

const API_BASE = import.meta.env.VITE_SITE_API ?? ''
const ContentCtx = createContext(null)

async function fetchJson(path, timeoutMs = 5000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(API_BASE + path, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`site api ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

/** Normalize the platform /site/products payload into the storefront product shape. */
/** Backend media refs come as absolute URLs, "/site/media/..." paths, or bare asset keys. */
const abs = (u) => {
  if (!u) return undefined
  if (/^https?:\/\//i.test(u)) return u
  if (u.startsWith('/')) return API_BASE + u
  return `${API_BASE}/site/media/file/${u}`
}

// Rich PDP content (description, variant labels/MRPs, nutrition, gallery) is static
// canonical content (ADR-0024); live API variants merge onto it by sizeMl so prices
// stay server-authoritative while the page stays rich when the API is unreachable.
const RICH_FIELDS = ['tagline', 'rating', 'reviewCount', 'story', 'highlights', 'perfectFor', 'ingredients', 'storage', 'shelfLife', 'nutrition', 'gallery']

function pickRich(fallback) {
  const rich = {}
  if (!fallback) return rich
  for (const key of RICH_FIELDS) {
    if (fallback[key] !== undefined && fallback[key] !== null) rich[key] = fallback[key]
  }
  return rich
}

function normalizeProducts(rows) {
  // Static fallback must expose the same `sizes` shape the API path builds —
  // otherwise an API outage (or a non-CORS origin like the smoke-test server)
  // silently removes every Add-to-Cart button from the store.
  if (!Array.isArray(rows) || rows.length === 0) {
    return defaultProducts.map(d => ({
      ...d,
      sizes: (d.variants ?? []).map(v => ({
        variantId: v.variantId,
        sku: v.sku ?? '',
        sizeMl: v.sizeMl,
        label: v.label,
        price: v.price,
        priceInclGst: v.priceInclGst ?? v.price,
        mrp: v.mrp ?? null,
        available: null,
      })),
    }))
  }
  return rows.map((p) => {
    const fallback = defaultProducts.find(
      (d) => d.id === String(p.code ?? '').toLowerCase()
        || (p.name && d.name.toLowerCase().includes(String(p.name).toLowerCase().split(' ').slice(-2).join(' ')))
        || (p.name && String(p.name).toLowerCase().includes(d.id)),
    )
    const staticVariants = fallback?.variants ?? []
    const apiVariants = Array.isArray(p.variants) ? p.variants : []
    const src = apiVariants.length ? apiVariants : staticVariants
    const sizes = src.map((v) => {
      const match = staticVariants.find((sv) => sv.sizeMl === v.sizeMl)
      const litres = v.sizeMl / 1000
      return {
        variantId: v.id ?? v.variantId,
        sku: v.sku ?? '',
        sizeMl: v.sizeMl,
        price: v.price != null ? Number(v.price) : undefined,
        priceInclGst: v.priceInclGst != null ? Number(v.priceInclGst) : undefined,
        label: v.label ?? match?.label ?? (Number.isInteger(litres) ? `${litres}L can` : `${v.sizeMl} ml bottle`),
        mrp: v.mrp ?? match?.mrp ?? null,
        // ADR-0033: live sellable units ride the catalog payload (honest scarcity).
        available: v.available != null ? Number(v.available) : null,
      }
    })
    const priced = sizes.filter((s) => s.priceInclGst != null || s.price != null)
    const minPrice = priced.length ? Math.min(...priced.map((s) => s.priceInclGst ?? s.price)) : (fallback?.price ?? 0)
    const maxPrice = priced.length ? Math.max(...priced.map((s) => s.priceInclGst ?? s.price)) : minPrice
    const mainImg = abs(p.imageUrl) ?? fallback?.img ?? assetUrl('/assets/img/img-02.jpg')
    return {
      id: fallback?.id ?? String(p.code ?? p.id).toLowerCase(),
      name: p.name ?? fallback?.name ?? 'Oil',
      price: minPrice,
      priceRange: priced.length > 1 ? `${inr(minPrice)} – ${inr(maxPrice)}` : null,
      category: fallback?.category ?? 'staples',
      img: mainImg,
      logo: fallback?.logo,
      // ADR-0033: merchandising rank + newest released batch from the catalog.
      sortRank: p.sortRank ?? fallback?.sortRank ?? 100,
      currentBatch: p.currentBatch ?? null,
      badge: p.badge ?? fallback?.badge ?? '',
      desc: p.shortDesc ?? fallback?.desc ?? '',
      longDesc: p.longDesc ?? fallback?.longDesc ?? undefined,
      variants: staticVariants,
      ...pickRich(fallback),
      gallery: [mainImg, ...(fallback?.gallery ?? []).slice(1)],
      sizes,
    }
  })
}

function normalizeTestimonials(items) {
  return items.map((t, i) => ({
    id: t.id ?? i + 1,
    rating: typeof t.rating === 'number' ? t.rating : null,
    review: t.review ?? t.quote ?? null,
    customerName: t.customerName ?? t.author ?? null,
    orderCount: typeof t.orderCount === 'number' ? t.orderCount : null,
    avatar: abs(t.avatar) ?? null,
  }))
}

export function ContentProvider({ children }) {
  const [state, setState] = useState({
    products: normalizeProducts([]),
    categories: defaultCategories,
    hero: null,
    banner: null,
    testimonials: defaultTestimonials,
    ticker: null,
    heads: null,
    processCopy: null,
    subscribe: null,
    subscribeDiscountPct: null,
    footerInfo: null,
    live: false,
  })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [products, content, config] = await Promise.all([
          fetchJson('/site/products'),
          fetchJson('/site/content'),
          // ADR-0038 derived-values rule: business parameters (subscription
          // discount) come from the backend that charges them. Non-fatal on
          // older backends — the shipped constant remains the fallback.
          fetchJson('/site/config').catch(() => null),
        ])
        if (cancelled) return
        const hero = content['hero:main'] ? { ...content['hero:main'], imageUrl: abs(content['hero:main'].imageUrl) } : null
        const banner = content['banner:main'] ? { ...content['banner:main'], imageUrl: abs(content['banner:main'].imageUrl) } : null
        setState({
          products: normalizeProducts(products),
          categories: defaultCategories,
          hero,
          banner,
          testimonials: content['testimonials']?.items?.length ? normalizeTestimonials(content.testimonials.items) : defaultTestimonials,
          ticker: content['ticker:items']?.items?.length ? content['ticker:items'].items : null,
          // ADR-0038: customer-editable copy blocks. Each consumer falls back
          // per-field to the shipped static strings — a partial block is safe.
          heads: content['section:heads'] ?? null,
          processCopy: content['process:copy'] ?? null,
          subscribe: content['subscribe:main'] ?? null,
          footerInfo: content['footer:main'] ?? null,
          subscribeDiscountPct: Number.isFinite(config?.subscribeDiscountPct) ? config.subscribeDiscountPct : null,
          live: true,
        })
      } catch {
        if (!cancelled) setState((s) => ({ ...s, live: false }))
      }
    })()
    return () => { cancelled = true }
  }, [])

  return <ContentCtx.Provider value={state}>{children}</ContentCtx.Provider>
}

export function useContent() {
  return useContext(ContentCtx)
}

/**
 * ADR-0038: customer-edited head for one section ({label,title,sub}).
 * Returns null when the buyer reads Telugu (the hand-written dictionary
 * wins, ADR-0029) or when no override exists — callers fall back per-field.
 */
export function useSectionHead(key) {
  const ctx = useContext(ContentCtx)
  const { lang } = useLanguage()
  if (lang !== 'en') return null
  const h = ctx?.heads?.[key]
  return h && typeof h === 'object' ? h : null
}
