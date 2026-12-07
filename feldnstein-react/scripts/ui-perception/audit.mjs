#!/usr/bin/env node
/**
 * UI perception audit (ADR-0040) — deterministic core.
 * capture → measure → compare against baseline.json.
 *
 * Usage:
 *   node scripts/ui-perception/audit.mjs [url]           audit, exit 1 on regression
 *   node scripts/ui-perception/audit.mjs [url] --update-baseline
 *
 * Default url: http://localhost:4174 (serve dist first) or pass a live origin.
 */
import puppeteer from 'puppeteer-core'
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const AXE_SOURCE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

const HERE = dirname(fileURLToPath(import.meta.url))
const URL_ARG = process.argv.find(a => a.startsWith('http')) ?? 'http://localhost:4174/'
const UPDATE = process.argv.includes('--update-baseline')
const BASELINE_PATH = join(HERE, 'baseline.json')
// ADR-0042: when FELDNSTEIN_AGENT_INGEST is set, the run is recorded in the
// agent observability store (admin console → Agent Runs). Ingestion failure
// logs a warning and never fails the audit — the contract is with the site,
// not the store. FELDNSTEIN_AGENT_AUTH is 'user:pass' or a full Basic header.
const INGEST_BASE = process.env.FELDNSTEIN_AGENT_INGEST
const INGEST_AUTH = process.env.FELDNSTEIN_AGENT_AUTH
const ARTIFACTS = join(HERE, 'artifacts', new Date().toISOString().replace(/[:.]/g, '-'))
mkdirSync(ARTIFACTS, { recursive: true })

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 812 },
  { name: 'desktop', width: 1440, height: 900 },
]

// The perceptual contract: floors/ceilings, not exact values. Tolerances
// exist because sub-pixel rendering differs across chromium builds.
const CONTRACT = {
  'foldPeekPx.mobile': { min: 24, why: 'ticker peek = the scroll cue (height doctrine)' },
  'foldPeekPx.desktop': { min: 24, why: 'ticker peek = the scroll cue (height doctrine)' },
  'smallTapTargets.mobile': { max: 0, why: 'WCAG 2.5.8 / Fitts: every visible button/link ≥40×40px on touch' },
  'contrastViolations.mobile': { max: 0, why: 'WCAG 1.4.3 AA: 4.5:1 body text, 3:1 large' },
  'contrastViolations.desktop': { max: 0, why: 'WCAG 1.4.3 AA' },
  'horizontalOverflowPx.mobile': { max: 1, why: 'no sideways scroll on a 375px viewport' },
  'horizontalOverflowPx.desktop': { max: 1, why: 'no sideways scroll' },
  'cls.desktop': { max: 0.1, why: 'Core Web Vitals "good" threshold' },
  'deadRailImages.mobile': { max: 0, why: 'logo rail is the navigation identity (ADR-0031)' },
  'sectionOrderOk.desktop': { min: 1, why: 'hero→ticker→collection→process→matrix→subscription order' },
  'axeCriticalSerious.mobile': { max: 0, why: 'axe-core (Deque): critical/serious WCAG violations — the industry floor' },
  'axeCriticalSerious.desktop': { max: 0, why: 'axe-core (Deque): critical/serious WCAG violations' },
}
// Every audited surface carries the same generic contract.
CONTRACT['pdp.headerPctVp.mobile'] = { max: 10, why: 'NN/g sticky-header budget: chrome ≤10% of viewport' }
CONTRACT['pdp.headerPctVp.desktop'] = { max: 10, why: 'NN/g sticky-header budget' }
CONTRACT['pdp.buyAffordanceVp.mobile'] = { min: 1, why: 'Baymard mobile PDP: buy affordance (inline CTA or sticky bar) in first viewport' }
CONTRACT['pdp.buyAffordanceVp.desktop'] = { min: 1, why: 'buy column above the fold' }
CONTRACT['pdp.galleryAspect.mobile'] = { min: 0.95, why: 'square gallery (Baymard image primacy; one ratio across surfaces)' }
CONTRACT['pdp.galleryAspect.desktop'] = { min: 0.95, why: 'square gallery' }
for (const pfx of ['pdp', 'cart', 'checkout', 'track', 'account']) {
  CONTRACT[`${pfx}.smallTapTargets.mobile`] = { max: 0, why: `${pfx}: every tap target ≥40px` }
  CONTRACT[`${pfx}.contrastViolations.mobile`] = { max: 0, why: `${pfx}: WCAG 1.4.3 AA` }
  CONTRACT[`${pfx}.contrastViolations.desktop`] = { max: 0, why: `${pfx}: WCAG 1.4.3 AA` }
  CONTRACT[`${pfx}.horizontalOverflowPx.mobile`] = { max: 1, why: `${pfx}: no sideways scroll` }
  CONTRACT[`${pfx}.axeCriticalSerious.mobile`] = { max: 0, why: `${pfx}: axe critical/serious = 0` }
  CONTRACT[`${pfx}.axeCriticalSerious.desktop`] = { max: 0, why: `${pfx}: axe critical/serious = 0` }
}

/* ---------- WCAG contrast helpers (computed in-page) ---------- */
const IN_PAGE = `(() => {
  const parse = (c) => {
    const m = c.match(/[\\d.]+/g)
    if (!m) return null
    return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 }
  }
  // alpha-composite semi-transparent layers over each other down to white
  const bgOf = (el) => {
    const layers = []
    let n = el
    while (n && n !== document.documentElement) {
      const c = parse(getComputedStyle(n).backgroundColor)
      if (c && c.a > 0) layers.push(c)
      if (c && c.a >= 1) break
      n = n.parentElement
    }
    let acc = { r: 255, g: 255, b: 255 }
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i]
      acc = { r: l.r * l.a + acc.r * (1 - l.a), g: l.g * l.a + acc.g * (1 - l.a), b: l.b * l.a + acc.b * (1 - l.a) }
    }
    return acc
  }
  const lum = (c) => {
    const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4) }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
  }
  window.__contrastViolations = () => {
    const bad = []
    const els = document.querySelectorAll('h1,h2,h3,p,a,button,span.section-label,.section-sub,.section-title')
    for (const el of els) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (!el.textContent.trim()) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.3) continue
      const fg = parse(cs.color)
      if (!fg) continue
      const bg = bgOf(el)
      // composite fg alpha over bg too (text-white/70 etc.)
      const eff = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }
      const l1 = lum(eff), l2 = lum(bg)
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && parseInt(cs.fontWeight) >= 700)
      const need = large ? 3 : 4.5
      if (ratio < need) bad.push({ text: el.textContent.trim().slice(0, 40), ratio: +ratio.toFixed(2), need })
    }
    return bad.slice(0, 20)
  }
})()`

async function measure(browser, vp, path = '', prefix = '') {
  const page = await browser.newPage()
  await page.setViewport({ width: vp.width, height: vp.height })
  const clsPromise = new Promise(res => {
    const t = setTimeout(() => res(0), 9000)
    page.exposeFunction('__clsDone', v => { clearTimeout(t); res(v) }).catch(() => {})
  })
  await page.evaluateOnNewDocument(`
    ${IN_PAGE}
    let cls = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
    setTimeout(() => window.__clsDone && window.__clsDone(+cls.toFixed(4)), 8000)
  `)
  await page.goto(URL_ARG + path, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForSelector(path ? '#root' : '#hero', { timeout: 30000 })
  await new Promise(r => setTimeout(r, 4000))

  await page.screenshot({ path: join(ARTIFACTS, `fold-${prefix || ''}${vp.name}.png`) })
  const m = await page.evaluate(() => {
    const out = {}
    // fold peek: how much of #ticker is visible above the fold (or mobile tab bar)
    const ticker = document.querySelector('#ticker')
    const tabs = [...document.querySelectorAll('.mobile-tab-bar, nav[class*="fixed"]')]
    const tabRect = tabs.map(t => t.getBoundingClientRect()).find(r => r.top > 0 && r.top < innerHeight && r.height > 0)
    const limit = tabRect ? tabRect.top : innerHeight
    out.foldPeekPx = ticker ? Math.max(0, Math.round(Math.min(ticker.getBoundingClientRect().bottom, limit) - ticker.getBoundingClientRect().top)) : 0
    // tap targets (touch viewport only — desktop uses pointer)
    out.smallTapTargets = [...document.querySelectorAll('a,button,[role="tab"],[role="button"]')]
      .filter(el => {
        const r = el.getBoundingClientRect()
        const cs = getComputedStyle(el)
        return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'
          && (r.width < 40 || r.height < 40)
      }).length
    out.contrastViolations = window.__contrastViolations().length
    out.contrastDetail = window.__contrastViolations()
    out.horizontalOverflowPx = Math.max(0, document.documentElement.scrollWidth - innerWidth)
    // rail image integrity
    out.deadRailImages = [...document.querySelectorAll('[data-testid="oil-rail"] img')]
      .filter(i => !i.complete || i.naturalWidth === 0).length
    // PDP spatial doctrine (docs/research/pdp-spatial-doctrine.md)
    const hdr = document.querySelector('#siteHeader')
    out.headerPctVp = hdr ? +(hdr.getBoundingClientRect().height / innerHeight * 100).toFixed(1) : 0
    const cta = [...document.querySelectorAll('button')].find(x => /add to cart/i.test(x.textContent) && !x.closest('.fixed'))
    const sticky = [...document.querySelectorAll('div.fixed')].find(el =>
      /lg:hidden/.test(el.className) && el.getBoundingClientRect().height > 0 &&
      ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(el).transform) && el.getBoundingClientRect().bottom <= innerHeight + 1)
    out.buyAffordanceVp = (cta && cta.getBoundingClientRect().bottom <= innerHeight) || sticky ? 1 : 0
    const gal = document.querySelector('main .aspect-square, main figure')
    out.galleryAspect = gal ? +((gal.getBoundingClientRect().height / gal.getBoundingClientRect().width) || 0).toFixed(2) : 0
    // section order (visual hierarchy skeleton)
    const order = ['hero', 'ticker', 'collection', 'process', 'matrix', 'subscription']
      .map(id => document.getElementById(id)?.getBoundingClientRect().top ?? null)
    out.sectionOrderOk = order.every(v => v !== null) &&
      order.every((v, i) => i === 0 || v >= order[i - 1] - 2) ? 1 : 0
    return out
  })
  m.cls = await Promise.race([clsPromise, new Promise(r => setTimeout(() => r(0), 9500))])
  // ADR-0040 §4 (research: ux-perception-people-and-repos.md): the Deque
  // axe-core engine — the industry's deterministic floor (WebAIM-six and
  // ~90 more rules). Violations carry selector + help so the report is
  // fix-oriented, not just a count.
  await page.addScriptTag({ content: AXE_SOURCE })
  const axe = await page.evaluate(async () => {
    const res = await window.axe.run(document, { resultTypes: ['violations'] })
    const sev = { critical: 0, serious: 0, moderate: 0, minor: 0 }
    const detail = []
    for (const v of res.violations) {
      sev[v.impact ?? 'minor'] += v.nodes.length
      if (v.impact === 'critical' || v.impact === 'serious') {
        detail.push({
          id: v.id, impact: v.impact, help: v.help,
          selectors: v.nodes.slice(0, 3).map(n => n.target.join(' ')),
        })
      }
    }
    return { sev, detail }
  })
  m.axeCriticalSerious = axe.sev.critical + axe.sev.serious
  m.axeModerate = axe.sev.moderate
  if (axe.detail.length) m.axeDetail = axe.detail
  await page.screenshot({ path: join(ARTIFACTS, `full-${prefix || ''}${vp.name}.png`), fullPage: true })
  await page.close()
  return m
}

const startedAt = new Date().toISOString()
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

const results = {}
for (const vp of VIEWPORTS) {
  for (const [path, prefix] of [
      ['', ''], ['#product/groundnut', 'pdp.'], ['#cart', 'cart.'],
      ['#checkout', 'checkout.'], ['#track', 'track.'], ['#account', 'account.'],
    ]) {
    const m = await measure(browser, vp, path, prefix)
    for (const [k, v] of Object.entries(m)) {
      if (k === 'contrastDetail' || k === 'axeDetail') { if (v.length) results[`${prefix}${k}.${vp.name}`] = v; continue }
      // home-only metrics (fold cue, rail, section order) are skipped on PDP
      if (prefix && ['foldPeekPx', 'deadRailImages', 'sectionOrderOk'].includes(k)) continue
      if (!prefix && ['headerPctVp', 'buyAffordanceVp', 'galleryAspect'].includes(k)) continue
      if (prefix && prefix !== 'pdp.' && ['buyAffordanceVp', 'galleryAspect'].includes(k)) continue
      results[`${prefix}${k}.${vp.name}`] = v
    }
  }
}
await browser.close()

writeFileSync(join(ARTIFACTS, 'report.json'), JSON.stringify({ url: URL_ARG, at: new Date().toISOString(), results }, null, 2))

if (UPDATE) {
  writeFileSync(BASELINE_PATH, JSON.stringify({ url: URL_ARG, acceptedAt: new Date().toISOString(), results }, null, 2))
  console.log('baseline updated:', BASELINE_PATH)
  process.exit(0)
}

let baseline = null
try { baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) } catch { /* first run */ }

let failures = 0
const eventRows = []
for (const [key, rule] of Object.entries(CONTRACT)) {
  const v = results[key]
  if (v === undefined) { console.log(`SKIP  ${key} (not measured)`); continue }
  const bad = (rule.min !== undefined && v < rule.min) || (rule.max !== undefined && v > rule.max)
  const drift = baseline && baseline.results[key] !== undefined && baseline.results[key] !== v
  console.log(`${bad ? 'FAIL' : 'PASS'}  ${key} = ${v}  (contract ${rule.min !== undefined ? '≥' + rule.min : '≤' + rule.max}${drift ? `; baseline was ${baseline.results[key]}` : ''}) — ${rule.why}`)
  eventRows.push({
    spanKey: key, seq: 1, kind: 'CHECK',
    status: bad ? 'FAIL' : 'PASS',
    message: `value ${v} (contract ${rule.min !== undefined ? '≥' + rule.min : '≤' + rule.max})`,
    meta: { value: v, contract: { min: rule.min, max: rule.max } },
  })
  if (bad) failures++
}

console.log(`\nartifacts: ${ARTIFACTS}`)
if (!UPDATE) await ingestRun(failures === 0 ? 'PASSED' : 'FAILED', eventRows)
if (failures) { console.log(`${failures} contract violation(s)`); process.exit(1) }
console.log('UI perception audit: contract satisfied')

/** ADR-0042: post run + per-check span events + the raw report to the agent
 *  observability store. Fire-and-forget: any failure is a warning, never an
 *  audit failure. No-op unless FELDNSTEIN_AGENT_INGEST is set. */
async function ingestRun(status, events) {
  if (!INGEST_BASE) return
  const runKey = `audit-${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}`
  const headers = { 'Content-Type': 'application/json' }
  if (INGEST_AUTH) {
    headers.Authorization = INGEST_AUTH.startsWith('Basic ') ? INGEST_AUTH
      : 'Basic ' + Buffer.from(INGEST_AUTH).toString('base64')
  }
  const post = async (path, body) => {
    const res = await fetch(INGEST_BASE.replace(/\/$/, '') + path, {
      method: 'POST', headers, body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`${path} → HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
  }
  try {
    await post('/g/agent-runs', {
      runKey, pipeline: 'ui-perception', origin: URL_ARG, status,
      startedAt, finishedAt: new Date().toISOString(),
      summary: { total: events.length, failed: events.filter((e) => e.status === 'FAIL').length },
      meta: { artifacts: ARTIFACTS },
    })
    await post(`/g/agent-runs/${runKey}/events`, events)
    await post(`/g/agent-runs/${runKey}/payloads`, {
      kind: 'report', payloadKey: runKey,
      body: JSON.stringify({ url: URL_ARG, at: new Date().toISOString(), results }),
    })
    console.log(`ingested as agent run ${runKey}`)
  } catch (e) {
    console.warn(`agent-run ingestion skipped: ${e.message}`)
  }
}
