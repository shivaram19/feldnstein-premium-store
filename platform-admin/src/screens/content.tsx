import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { Button, Field, LoadingRows, Pill, useToast } from '../ui'
import { api } from '../api/client'
import { type OilProduct, gaanugu } from '../api/types'
import { providerTone, tryParseJson, useAiGenerate } from '../api/marketing'

/* ================= SITE CONTENT ================= */
const TABS = ['Hero', 'Banner', 'Testimonials', 'Ticker', 'Headings', 'Process', 'Subscribe', 'Footer', 'Products', 'Advanced'] as const

export function SiteContentScreen() {
  const [sub, setSub] = useState<(typeof TABS)[number]>('Hero')
  return (
    <section>
      <div className="toolbar">
        <div className="filter-row">
          {TABS.map((t) => (
            <Pill key={t} tone={sub === t ? 'forest' : 'plain'} selected={sub === t} onClick={() => setSub(t)}>{t}</Pill>
          ))}
        </div>
      </div>
      {sub === 'Hero' && <HeroEditor />}
      {sub === 'Banner' && <BannerEditor />}
      {sub === 'Testimonials' && <TestimonialsEditor />}
      {sub === 'Ticker' && <TickerEditor />}
      {sub === 'Headings' && <HeadingsEditor />}
      {sub === 'Process' && <ProcessEditor />}
      {sub === 'Subscribe' && <SubscribeEditor />}
      {sub === 'Footer' && <FooterEditor />}
      {sub === 'Products' && <ProductsEditor />}
      {sub === 'Advanced' && <AdvancedEditor />}
    </section>
  )
}

/* ---- shared: load/save a JSON content block ---- */
function useBlock(key: string) {
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)
  const toast = useToast()
  const load = useCallback(() => {
    setLoading(true)
    api.get<{ payload: unknown }>(`/g/site-content/${encodeURIComponent(key)}`)
      .then((b) => {
        // payload may arrive parsed (object) or as a raw JSON string — accept both
        const raw = b?.payload
        const parsed = typeof raw === 'string' ? tryParseJson(raw) : raw
        setPayload(parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? parsed as Record<string, unknown>
          : {})
      })
      .catch(() => setPayload({}))
      .finally(() => setLoading(false))
  }, [key])
  useEffect(load, [load])
  const save = async (next: Record<string, unknown>) => {
    try {
      await api.update(`/g/site-content/${encodeURIComponent(key)}`, { payload: JSON.stringify(next) })
      toast('success', 'Saved')
      setPayload(next)
    } catch (e) { toast('error', e instanceof Error ? e.message : String(e)) }
  }
  return { payload, loading, save }
}

function BlockCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card" style={{ padding: 16, maxWidth: 860, marginBottom: 22 }}>
      <div style={{ fontWeight: 800, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 12 }}>{title}</div>
      {children}
    </div>
  )
}

/* ---- published assets for pickers ---- */
interface PublishedAsset { id: number; assetKey: string; variants: Record<string, string> }

function usePublishedAssets() {
  const [assets, setAssets] = useState<PublishedAsset[]>([])
  useEffect(() => {
    api.list<PublishedAsset & { status: string }>('/g/media')
      .then((rows) => setAssets(rows.filter((r) => r.status === 'PUBLISHED')))
      .catch(() => undefined)
  }, [])
  return assets
}

function AssetPicker({ label, value, onChange, variant }: {
  label: string; value: string; onChange: (url: string) => void; variant: string
}) {
  const assets = usePublishedAssets()
  return (
    <Field label={label}>
      <select className="input" style={{ width: '100%' }}
        value={assets.find((a) => a.variants[variant] === value)?.assetKey ?? ''}
        onChange={(e) => {
          const a = assets.find((x) => x.assetKey === e.target.value)
          onChange(a?.variants[variant] ?? '')
        }}>
        <option value="">— none —</option>
        {assets.map((a) => <option key={a.assetKey} value={a.assetKey}>{a.assetKey}</option>)}
      </select>
    </Field>
  )
}

/* ---- Hero ---- */
function HeroEditor() {
  const { payload, loading, save } = useBlock('hero:main')
  const [form, setForm] = useState({ headline: '', subcopy: '', imageUrl: '' })
  const [provider, setProvider] = useState<string | null>(null)
  const ai = useAiGenerate()
  const toast = useToast()
  useEffect(() => { if (payload) setForm({
    headline: String(payload.headline ?? ''), subcopy: String(payload.subcopy ?? ''), imageUrl: String(payload.imageUrl ?? ''),
  }) }, [payload])
  const generate = async () => {
    const res = await ai.run('hero-copy', {})
    if (!res) return
    const parsed = tryParseJson(res.text)
    const o = (Array.isArray(parsed) ? parsed[0] : parsed) as Record<string, unknown> | null
    if (typeof o?.headline !== 'string') {
      toast('error', 'The AI response didn’t match the hero-copy shape — try again.')
      return
    }
    setForm((f) => ({ ...f, headline: o.headline as string, subcopy: typeof o.subcopy === 'string' ? o.subcopy : f.subcopy }))
    setProvider(res.provider)
  }
  if (loading || !payload) return <LoadingRows cols={3} />
  return (
    <BlockCard title="Homepage hero">
      <AssetPicker label="Hero image (16:9)" value={form.imageUrl} variant="hero"
        onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
      {form.imageUrl && <img src={form.imageUrl} alt="hero preview" style={{ width: '100%', maxWidth: 480, borderRadius: 6, marginBottom: 12 }} />}
      <Field label="Headline"><input className="input" style={{ width: '100%' }} value={form.headline} onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))} /></Field>
      <Field label="Subcopy"><input className="input" style={{ width: '100%' }} value={form.subcopy} onChange={(e) => setForm((f) => ({ ...f, subcopy: e.target.value }))} /></Field>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button variant="gold" disabled={!form.headline} onClick={() => save({ ...payload, ...form })}>Save hero</Button>
        <Button variant="ghost" small disabled={ai.busy} onClick={generate}>{ai.busy ? 'Generating…' : '✨ Generate'}</Button>
        {provider && <Pill tone={providerTone(provider)}>{provider}</Pill>}
      </div>
    </BlockCard>
  )
}

/* ---- Banner ---- */
function BannerEditor() {
  const { payload, loading, save } = useBlock('banner:main')
  const [form, setForm] = useState({ heading: '', imageUrl: '', link: '' })
  useEffect(() => { if (payload) setForm({
    heading: String(payload.heading ?? ''), imageUrl: String(payload.imageUrl ?? ''), link: String(payload.link ?? ''),
  }) }, [payload])
  if (loading || !payload) return <LoadingRows cols={3} />
  return (
    <BlockCard title="Collection banner (21:9)">
      <AssetPicker label="Banner image" value={form.imageUrl} variant="banner"
        onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
      <Field label="Heading"><input className="input" style={{ width: '100%' }} value={form.heading} onChange={(e) => setForm((f) => ({ ...f, heading: e.target.value }))} /></Field>
      <Field label="Link (optional)"><input className="input" style={{ width: '100%' }} value={form.link} onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))} placeholder="/#collection" /></Field>
      <Button variant="gold" disabled={!form.heading} onClick={() => save({ ...payload, ...form })}>Save banner</Button>
    </BlockCard>
  )
}

/* ---- Testimonials ---- */
interface TestimonialItem { quote: string; author: string; location: string }

function TestimonialsEditor() {
  const { payload, loading, save } = useBlock('testimonials')
  const [items, setItems] = useState<TestimonialItem[]>([])
  const [provider, setProvider] = useState<string | null>(null)
  const ai = useAiGenerate()
  const toast = useToast()
  useEffect(() => { if (payload) setItems((payload.items as TestimonialItem[]) ?? []) }, [payload])
  if (loading || !payload) return <LoadingRows cols={3} />
  const set = (i: number, patch: Partial<TestimonialItem>) =>
    setItems((arr) => arr.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const generate = async () => {
    const res = await ai.run('testimonial', {})
    if (!res) return
    const parsed = tryParseJson(res.text)
    const o = (Array.isArray(parsed) ? parsed[0] : parsed) as Record<string, unknown> | null
    if (typeof o?.quote !== 'string') {
      toast('error', 'The AI response didn’t match the testimonial shape — try again.')
      return
    }
    setItems((arr) => [...arr, {
      quote: o.quote as string,
      author: typeof o.author === 'string' ? o.author : '',
      location: typeof o.location === 'string' ? o.location : '',
    }])
    setProvider(res.provider)
  }
  return (
    <BlockCard title="Testimonials">
      {items.map((it, i) => (
        <div key={i} style={{ border: '1px solid var(--hairline)', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <Field label="Quote"><input className="input" style={{ width: '100%' }} value={it.quote} onChange={(e) => set(i, { quote: e.target.value })} /></Field>
          <div style={{ display: 'flex', gap: 12 }}>
            <Field label="Author"><input className="input" value={it.author} onChange={(e) => set(i, { author: e.target.value })} /></Field>
            <Field label="Location"><input className="input" value={it.location} onChange={(e) => set(i, { location: e.target.value })} /></Field>
          </div>
          <Button variant="ghost" small onClick={() => setItems((arr) => arr.filter((_, j) => j !== i))}>Remove</Button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button variant="ghost" small onClick={() => setItems((arr) => [...arr, { quote: '', author: '', location: '' }])}>+ Add testimonial</Button>
        <Button variant="gold" disabled={items.some((i) => !i.quote || !i.author)} onClick={() => save({ items })}>Save testimonials</Button>
        <Button variant="ghost" small disabled={ai.busy} onClick={generate}>{ai.busy ? 'Generating…' : '✨ Generate'}</Button>
        {provider && <Pill tone={providerTone(provider)}>{provider}</Pill>}
      </div>
    </BlockCard>
  )
}

/* ---- Ticker ---- */
function TickerEditor() {
  const { payload, loading, save } = useBlock('ticker:items')
  const [items, setItems] = useState<string[]>([])
  const [provider, setProvider] = useState<string | null>(null)
  const ai = useAiGenerate()
  const toast = useToast()
  useEffect(() => { if (payload) setItems((payload.items as string[]) ?? []) }, [payload])
  if (loading || !payload) return <LoadingRows cols={2} />
  const generate = async () => {
    const res = await ai.run('ticker-lines', {})
    if (!res) return
    const parsed = tryParseJson(res.text)
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object'
        ? (Object.values(parsed as Record<string, unknown>).find(Array.isArray) ?? null)
        : null
    const lines = (arr ?? []).filter((x): x is string => typeof x === 'string' && !!x.trim())
    if (!lines.length) {
      toast('error', 'The AI response didn’t include any ticker lines — try again.')
      return
    }
    setItems((cur) => [...cur.filter((x) => x.trim()), ...lines])
    setProvider(res.provider)
  }
  return (
    <BlockCard title="Ticker headlines">
      {items.map((it, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <input className="input" style={{ flex: 1 }} value={it} onChange={(e) => setItems((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} />
          <Button variant="ghost" small onClick={() => setItems((arr) => arr.filter((_, j) => j !== i))}>✕</Button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button variant="ghost" small onClick={() => setItems((arr) => [...arr, ''])}>+ Add line</Button>
        <Button variant="gold" disabled={items.some((i) => !i.trim())} onClick={() => save({ items })}>Save ticker</Button>
        <Button variant="ghost" small disabled={ai.busy} onClick={generate}>{ai.busy ? 'Generating…' : '✨ Generate'}</Button>
        {provider && <Pill tone={providerTone(provider)}>{provider}</Pill>}
      </div>
    </BlockCard>
  )
}

/* ---- Products (marketing per oil) ---- */
interface Mkt { badge: string; shortDesc: string; longDesc: string; cardAssetId: number | null }

function ProductsEditor() {
  const [prods, setProds] = useState<OilProduct[] | null>(null)
  const [mkt, setMkt] = useState<Record<number, Mkt>>({})
  const [assets, setAssets] = useState<(PublishedAsset & { status: string })[]>([])
  const toast = useToast()
  useEffect(() => {
    gaanugu.list<OilProduct>('/oil-products?size=500').then(setProds).catch(() => undefined)
    api.list<PublishedAsset & { status: string }>('/g/media').then(setAssets).catch(() => undefined)
    api.list<{ productId: number; badge?: string; shortDesc?: string; longDesc?: string; cardAssetId?: number }>('/g/site-content/product-marketing')
      .then((rows) => setMkt(Object.fromEntries(rows.map((r) => [r.productId, {
        badge: r.badge ?? '', shortDesc: r.shortDesc ?? '', longDesc: r.longDesc ?? '', cardAssetId: r.cardAssetId ?? null,
      }]))))
      .catch(() => undefined)
  }, [])
  const save = async (p: OilProduct) => {
    const f = mkt[p.id] ?? { badge: '', shortDesc: '', longDesc: '', cardAssetId: null }
    try {
      await api.update(`/g/site-content/product-marketing/${p.id}`, {
        badge: f.badge || null, shortDesc: f.shortDesc || null, longDesc: f.longDesc || null, cardAssetId: f.cardAssetId,
      })
      toast('success', `${p.name} marketing saved`)
    } catch (e) { toast('error', e instanceof Error ? e.message : String(e)) }
  }
  if (!prods) return <LoadingRows cols={4} />
  const cardAssets = assets.filter((a) => a.status === 'PUBLISHED')
  return (
    <>
      {prods.filter((p) => p.active).map((p) => {
        const f = mkt[p.id] ?? { badge: '', shortDesc: '', longDesc: '', cardAssetId: null }
        const set = (patch: Partial<Mkt>) => setMkt((m) => ({ ...m, [p.id]: { ...f, ...patch } }))
        const chosen = cardAssets.find((a) => a.id === f.cardAssetId)
        return (
          <BlockCard key={p.id} title={p.name}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ width: 160 }}>
                {chosen?.variants.thumb
                  ? <img src={chosen.variants.thumb} alt={p.name} style={{ width: '100%', borderRadius: 6, aspectRatio: '4 / 5', objectFit: 'cover' }} />
                  : <div style={{ aspectRatio: '4 / 5', borderRadius: 6, background: 'var(--cream)', display: 'grid', placeItems: 'center', color: 'var(--muted)', fontSize: 11, textAlign: 'center', padding: 8 }}>no card image — storefront uses its default</div>}
              </div>
              <div style={{ flex: 1, minWidth: 280 }}>
                <Field label="Card image (4:5)">
                  <select className="input" style={{ width: '100%' }} value={f.cardAssetId ?? ''} onChange={(e) => set({ cardAssetId: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">— none —</option>
                    {cardAssets.map((a) => <option key={a.id} value={a.id}>{a.assetKey}</option>)}
                  </select>
                </Field>
                <Field label="Badge"><input className="input" style={{ width: '100%' }} value={f.badge} onChange={(e) => set({ badge: e.target.value })} placeholder="Single-Origin Harvest" /></Field>
                <Field label="Short description"><input className="input" style={{ width: '100%' }} value={f.shortDesc} onChange={(e) => set({ shortDesc: e.target.value })} /></Field>
                <Field label="Long description"><textarea className="input" style={{ width: '100%', minHeight: 80 }} value={f.longDesc} onChange={(e) => set({ longDesc: e.target.value })} /></Field>
                <Button variant="gold" onClick={() => save(p)}>Save</Button>
              </div>
            </div>
          </BlockCard>
        )
      })}
      {prods.filter((p) => p.active).map((p) => (
        <ProductRichEditor key={`rich-${p.id}`} code={p.code} name={p.name} />
      ))}
    </>
  )
}

/* ================= ADR-0038 editors =================
   Typed-first (poka-yoke: the form makes malformed content unrepresentable),
   empty fields are OMITTED on save so the storefront's per-field fallback
   (override ?? shipped default) keeps working. Length limits come from the
   measured layout envelopes (docs/research/customer-editable-content-
   research.md §4/§6). */

const HEAD_SECTIONS = [
  { key: 'collection', label: 'Collection (the oils rail)' },
  { key: 'process', label: 'Process (seed to bottle)' },
  { key: 'matrix', label: 'Standard (comparison)' },
  { key: 'subscribe', label: 'Subscribe' },
  { key: 'testimonials', label: 'Testimonials' },
] as const

type HeadForm = Record<string, { label: string; title: string; sub: string }>

function HeadingsEditor() {
  const { payload, loading, save } = useBlock('section:heads')
  const [form, setForm] = useState<HeadForm>({})
  useEffect(() => {
    if (!payload) return
    const next: HeadForm = {}
    for (const s of HEAD_SECTIONS) {
      const h = (payload[s.key] ?? {}) as Record<string, unknown>
      next[s.key] = { label: String(h.label ?? ''), title: String(h.title ?? ''), sub: String(h.sub ?? '') }
    }
    setForm(next)
  }, [payload])
  if (loading || !payload) return <LoadingRows cols={3} />
  const set = (key: string, patch: Partial<{ label: string; title: string; sub: string }>) =>
    setForm((f) => ({ ...f, [key]: { ...f[key], ...patch } }))
  const submit = () => {
    const out: Record<string, Record<string, string>> = {}
    for (const s of HEAD_SECTIONS) {
      const f = form[s.key]
      const clean = Object.fromEntries(Object.entries(f ?? {}).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
      if (Object.keys(clean).length) out[s.key] = clean
    }
    save(out)
  }
  return (
    <BlockCard title="Section headings — blank field = shipped default stays">
      {HEAD_SECTIONS.map((s) => (
        <div key={s.key} style={{ border: '1px solid var(--hairline)', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8 }}>{s.label}</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Field label="Label (≤60)"><input className="input" maxLength={60} value={form[s.key]?.label ?? ''} onChange={(e) => set(s.key, { label: e.target.value })} /></Field>
            <Field label="Title (≤90)"><input className="input" style={{ width: 320 }} maxLength={90} value={form[s.key]?.title ?? ''} onChange={(e) => set(s.key, { title: e.target.value })} /></Field>
          </div>
          <Field label="Subtitle (≤220)"><input className="input" style={{ width: '100%' }} maxLength={220} value={form[s.key]?.sub ?? ''} onChange={(e) => set(s.key, { sub: e.target.value })} /></Field>
        </div>
      ))}
      <Button variant="gold" onClick={submit}>Save headings</Button>
    </BlockCard>
  )
}

const PROCESS_STEPS = [
  { id: '1', name: 'Sourcing & Sun-Drying' },
  { id: '2', name: 'Bull Pressing' },
  { id: '3', name: 'Natural Settling' },
  { id: '4', name: 'Bottling' },
] as const

type StepForm = Record<string, { short: string; title: string; body: string }>

function ProcessEditor() {
  const { payload, loading, save } = useBlock('process:copy')
  const [form, setForm] = useState<StepForm>({})
  useEffect(() => {
    if (!payload) return
    const steps = (payload.steps ?? {}) as Record<string, Record<string, unknown>>
    const next: StepForm = {}
    for (const s of PROCESS_STEPS) {
      const st = steps[s.id] ?? {}
      next[s.id] = { short: String(st.short ?? ''), title: String(st.title ?? ''), body: String(st.body ?? '') }
    }
    setForm(next)
  }, [payload])
  if (loading || !payload) return <LoadingRows cols={3} />
  const set = (id: string, patch: Partial<{ short: string; title: string; body: string }>) =>
    setForm((f) => ({ ...f, [id]: { ...f[id], ...patch } }))
  const submit = () => {
    const steps: Record<string, Record<string, string>> = {}
    for (const s of PROCESS_STEPS) {
      const clean = Object.fromEntries(Object.entries(form[s.id] ?? {}).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
      if (Object.keys(clean).length) steps[s.id] = clean
    }
    save({ ...payload, steps })
  }
  return (
    <BlockCard title="Process steps — blank field = shipped default stays">
      {PROCESS_STEPS.map((s) => (
        <div key={s.id} style={{ border: '1px solid var(--hairline)', borderRadius: 8, padding: 12, marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8 }}>Step {s.id} — {s.name}</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Field label="Rail label (≤20)"><input className="input" maxLength={20} value={form[s.id]?.short ?? ''} onChange={(e) => set(s.id, { short: e.target.value })} /></Field>
            <Field label="Card title (≤60)"><input className="input" style={{ width: 300 }} maxLength={60} value={form[s.id]?.title ?? ''} onChange={(e) => set(s.id, { title: e.target.value })} /></Field>
          </div>
          <Field label="Card body (≤400)"><textarea className="input" style={{ width: '100%', minHeight: 64 }} maxLength={400} value={form[s.id]?.body ?? ''} onChange={(e) => set(s.id, { body: e.target.value })} /></Field>
        </div>
      ))}
      <Button variant="gold" onClick={submit}>Save process copy</Button>
    </BlockCard>
  )
}

function SubscribeEditor() {
  const { payload, loading, save } = useBlock('subscribe:main')
  const [form, setForm] = useState({ heading: '', sub: '' })
  useEffect(() => { if (payload) setForm({ heading: String(payload.heading ?? ''), sub: String(payload.sub ?? '') }) }, [payload])
  if (loading || !payload) return <LoadingRows cols={2} />
  const submit = () => {
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
    save(clean)
  }
  return (
    <BlockCard title="Subscribe panel — blank field = shipped default stays">
      <Field label="Heading (≤90)"><input className="input" style={{ width: '100%' }} maxLength={90} value={form.heading} onChange={(e) => setForm((f) => ({ ...f, heading: e.target.value }))} placeholder="Get First Press Access" /></Field>
      <Field label="Pitch (≤220)"><textarea className="input" style={{ width: '100%', minHeight: 64 }} maxLength={220} value={form.sub} onChange={(e) => setForm((f) => ({ ...f, sub: e.target.value }))} /></Field>
      <Button variant="gold" onClick={submit}>Save subscribe copy</Button>
    </BlockCard>
  )
}

function FooterEditor() {
  const { payload, loading, save } = useBlock('footer:main')
  const [form, setForm] = useState({ about: '', store: '', mill: '', email: '' })
  useEffect(() => { if (payload) setForm({
    about: String(payload.about ?? ''), store: String(payload.store ?? ''),
    mill: String(payload.mill ?? ''), email: String(payload.email ?? ''),
  }) }, [payload])
  if (loading || !payload) return <LoadingRows cols={2} />
  const submit = () => {
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
    save(clean)
  }
  const emailBad = form.email.trim() !== '' && !/.+@.+\..+/.test(form.email.trim())
  return (
    <BlockCard title="Footer — blank field = shipped default stays">
      <Field label="Brand blurb (≤240)"><textarea className="input" style={{ width: '100%', minHeight: 64 }} maxLength={240} value={form.about} onChange={(e) => setForm((f) => ({ ...f, about: e.target.value }))} /></Field>
      <Field label="Store address (≤120)"><input className="input" style={{ width: '100%' }} maxLength={120} value={form.store} onChange={(e) => setForm((f) => ({ ...f, store: e.target.value }))} /></Field>
      <Field label="Mill address (≤120)"><input className="input" style={{ width: '100%' }} maxLength={120} value={form.mill} onChange={(e) => setForm((f) => ({ ...f, mill: e.target.value }))} /></Field>
      <Field label="Contact email">
        <input className="input" style={{ width: '100%', borderColor: emailBad ? 'var(--red, #b3261e)' : undefined }} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="contact@feldnstein.com" />
        {emailBad && <div style={{ fontSize: 11, color: 'var(--red, #b3261e)', marginTop: 4 }}>That doesn’t look like an email address.</div>}
      </Field>
      <Button variant="gold" disabled={emailBad} onClick={submit}>Save footer</Button>
    </BlockCard>
  )
}

/* ---- Advanced: any block key, raw JSON (ADR-0038 rule 4) ---- */
function AdvancedEditor() {
  const [key, setKey] = useState('')
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  let parseError: string | null = null
  try { JSON.parse(text || 'null') } catch (e) { parseError = e instanceof Error ? e.message : 'invalid JSON' }
  const load = async () => {
    const k = key.trim()
    if (!k) return
    setBusy(true)
    try {
      const b = await api.get<{ payload: unknown }>(`/g/site-content/${encodeURIComponent(k)}`)
      const raw = b?.payload
      const parsed = typeof raw === 'string' ? tryParseJson(raw) : raw
      setText(JSON.stringify(parsed ?? {}, null, 2))
      setLoadedKey(k)
    } catch {
      setText('{}')
      setLoadedKey(k)
      toast('error', `No existing block "${k}" — saving will create it.`)
    } finally { setBusy(false) }
  }
  const saveAdvanced = async () => {
    if (!loadedKey || parseError) return
    try {
      await api.update(`/g/site-content/${encodeURIComponent(loadedKey)}`, { payload: text })
      toast('success', `Saved ${loadedKey}`)
    } catch (e) { toast('error', e instanceof Error ? e.message : String(e)) }
  }
  return (
    <BlockCard title="Advanced — raw block editor (know the catalog in ADR-0038 before saving)">
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input className="input" style={{ flex: 1 }} value={key} onChange={(e) => setKey(e.target.value)}
          placeholder="block key — e.g. section:heads, hero:main, ticker:items" />
        <Button variant="ghost" disabled={busy || !key.trim()} onClick={load}>{busy ? 'Loading…' : 'Load'}</Button>
      </div>
      {loadedKey && (
        <>
          <textarea className="input" style={{ width: '100%', minHeight: 280, fontFamily: 'monospace', fontSize: 12 }}
            value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
          {parseError
            ? <div style={{ fontSize: 11, color: 'var(--red, #b3261e)', margin: '6px 0' }}>Invalid JSON: {parseError}</div>
            : <div style={{ fontSize: 11, color: 'var(--muted)', margin: '6px 0' }}>Valid JSON — saving to “{loadedKey}”.</div>}
          <Button variant="gold" disabled={!!parseError} onClick={saveAdvanced}>Save {loadedKey}</Button>
        </>
      )}
    </BlockCard>
  )
}

/* ---- Product rich content (ADR-0038: product:rich:<code> blocks) ---- */
function ProductRichEditor({ code, name }: { code: string; name: string }) {
  const key = `product:rich:${code.toLowerCase()}`
  const { payload, loading, save } = useBlock(key)
  const [form, setForm] = useState({ tagline: '', story: '', highlights: '', perfectFor: '', ingredients: '', storage: '', shelfLife: '' })
  useEffect(() => {
    if (!payload) return
    const pf = Array.isArray(payload.perfectFor)
      ? (payload.perfectFor as { icon?: string; label?: string }[]).map((x) => `${x.icon ?? 'restaurant'}: ${x.label ?? ''}`).join('\n')
      : ''
    setForm({
      tagline: String(payload.tagline ?? ''),
      story: Array.isArray(payload.story) ? (payload.story as string[]).join('\n\n') : String(payload.story ?? ''),
      highlights: Array.isArray(payload.highlights) ? (payload.highlights as string[]).join('\n') : '',
      perfectFor: pf,
      ingredients: String(payload.ingredients ?? ''),
      storage: String(payload.storage ?? ''),
      shelfLife: String(payload.shelfLife ?? ''),
    })
  }, [payload])
  if (loading || !payload) return <LoadingRows cols={2} />
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = () => {
    const out: Record<string, unknown> = {}
    if (form.tagline.trim()) out.tagline = form.tagline.trim()
    const story = form.story.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)
    if (story.length) out.story = story
    const hl = form.highlights.split('\n').map((s) => s.trim()).filter(Boolean)
    if (hl.length) out.highlights = hl
    const pf = form.perfectFor.split('\n').map((l) => {
      const [icon, ...rest] = l.split(':')
      const label = rest.join(':').trim()
      return label ? { icon: icon.trim() || 'restaurant', label } : null
    }).filter(Boolean)
    if (pf.length) out.perfectFor = pf
    for (const k of ['ingredients', 'storage', 'shelfLife'] as const) {
      if (form[k].trim()) out[k] = form[k].trim()
    }
    save(out)
  }
  return (
    <BlockCard title={`${name} — rich PDP content (blank = shipped default)`}>
      <Field label="Tagline (≤160)"><input className="input" style={{ width: '100%' }} maxLength={160} value={form.tagline} onChange={set('tagline')} placeholder="Saurashtra peanuts · Bull-driven Gaanuga · …" /></Field>
      <Field label="Story — paragraphs separated by a blank line"><textarea className="input" style={{ width: '100%', minHeight: 100 }} value={form.story} onChange={set('story')} /></Field>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Field label="Highlights — one per line"><textarea className="input" style={{ width: 260, minHeight: 80 }} value={form.highlights} onChange={set('highlights')} placeholder={'Bull Driven Gaanuga\nWood Pressed'} /></Field>
        <Field label="Perfect for — one per line, 'icon: Label'"><textarea className="input" style={{ width: 260, minHeight: 80 }} value={form.perfectFor} onChange={set('perfectFor')} placeholder={'skillet: Deep Frying\nsoup_kitchen: Sautéing'} /></Field>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Field label="Ingredients"><input className="input" style={{ width: 220 }} maxLength={80} value={form.ingredients} onChange={set('ingredients')} /></Field>
        <Field label="Storage"><input className="input" style={{ width: 300 }} maxLength={120} value={form.storage} onChange={set('storage')} /></Field>
        <Field label="Shelf life"><input className="input" style={{ width: 240 }} maxLength={80} value={form.shelfLife} onChange={set('shelfLife')} /></Field>
      </div>
      <Button variant="gold" onClick={submit}>Save rich content</Button>
    </BlockCard>
  )
}
