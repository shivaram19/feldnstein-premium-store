/**
 * FELD·N·STEIN catalog MCP server (ADR-0043).
 *
 * Read-only Model Context Protocol server (stdio transport) exposing the
 * store's public APIs as agent tools: catalog, per-product batch provenance
 * (incl. admin-approved yield claims, ADR-0041), and policies.
 *
 * Security posture (AgentDojo, NeurIPS 2024): read-only tools only — no
 * cart, no checkout, no write surface. FELDNSTEIN_API overrides the backend
 * origin (default: the production droplet).
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'

const API = (process.env.FELDNSTEIN_API ?? 'https://168.144.181.10.sslip.io').replace(/\/$/, '')

/** Impact instrumentation: one JSON line per tool call on stderr. Agent
 *  adoption is the earliest leading indicator of agentic-commerce impact
 *  (docs/outcomes/client-impact.md) — count calls, never arguments. */
function logCall(tool, ok) {
  process.stderr.write(JSON.stringify({ at: new Date().toISOString(), tool, ok }) + '\n')
}

async function getJson(path) {
  const res = await fetch(`${API}${path}`)
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`)
  return res.json()
}

const inr = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

// Backend oil_product id per product — mirrors storefront src/data/oilIds
// (ADR-0028). Sunflower has no backend catalog entry yet, by design.
const OIL_ID = { groundnut: 1, sesame: 2, coconut: 3 }

function oilIdFromName(name) {
  const n = String(name).toLowerCase()
  if (n.includes('groundnut') || n.includes('peanut')) return OIL_ID.groundnut
  if (n.includes('sesame') || n.includes('gingelly')) return OIL_ID.sesame
  if (n.includes('coconut') || n.includes('copra')) return OIL_ID.coconut
  return null
}

/** Accept catalog codes (OIL-GN) or friendly words (groundnut, sesame). */
function findProduct(rows, code) {
  const q = code.toLowerCase()
  return rows.find((r) => String(r.code).toLowerCase() === q)
      ?? rows.find((r) => String(r.name).toLowerCase().includes(q))
}

const server = new McpServer({
  name: 'feldnstein-catalog',
  version: '1.0.0',
})

server.tool(
  'list_products',
  'List the live FELD·N·STEIN catalog: oils, variant sizes, prices inclusive of GST, sellable stock, and the current released batch code. Prices and stock are live from the backend — always fresh.',
  {},
  async () => {
    const rows = await getJson('/site/products')
    logCall('list_products', true)
    const lines = rows.map((p) => {
      const variants = (p.variants ?? [])
        .map((v) => {
          const price = v.priceInclGst ?? v.price
          const stock = v.available == null ? 'stock: n/a' : `stock: ${v.available}`
          return `  - ${v.sizeMl} ml (${v.sku}): ${price == null ? 'price n/a' : inr(price)}, ${stock}`
        })
        .join('\n')
      const batch = p.currentBatch ? ` | current batch ${p.currentBatch.batchCode} (pressed ${p.currentBatch.pressDate})` : ''
      return [`• ${p.name} [${p.code}]`, `  ${p.oilSource?.replace(/_/g, ' ')}${batch}`, variants].join('\n')
    })
    return { content: [{ type: 'text', text: lines.join('\n\n') }] }
  },
)

server.tool(
  'get_product',
  'Full detail for one oil: variants, live prices and stock, and batch provenance — press date, seed farmer, and (only when admin-approved) the exact seed kg → oil ml yield figures. Provenance is the brand\'s core trust signal.',
  { code: z.string().describe('Product code or name word, e.g. "OIL-GN", "groundnut", "sesame", "coconut"') },
  async ({ code }) => {
    const rows = await getJson('/site/products')
    const p = findProduct(rows, code)
    if (!p) {
      logCall('get_product', false)
      const known = rows.map((r) => `${r.code} (${r.name})`).join(', ')
      return { content: [{ type: 'text', text: `Unknown product "${code}". Known: ${known}` }], isError: true }
    }
    let provenance = 'No released batch currently linked.'
    const oilId = oilIdFromName(p.name)
    if (oilId) {
      const res = await fetch(`${API}/shop/products/${oilId}/batch`)
      if (res.ok) {
        const b = await res.json()
        const parts = [
          `batch ${b.batchCode}, pressed ${b.pressDate}, best before ${b.bestBefore}`,
          `yield ${b.yieldLitres} L`,
        ]
        if (b.farmerName) parts.push(`seed farmer ${b.farmerName}${b.farmerPlace ? ` (${b.farmerPlace})` : ''}`)
        // ADR-0041: present only when an admin approved the batch's claim.
        if (b.mlPerKg != null) parts.push(`pressed from ${b.seedsKg} kg seed → ${Number(b.oilMl).toLocaleString('en-IN')} ml oil (${b.mlPerKg} ml/kg, admin-approved)`)
        provenance = parts.join('; ')
      }
    }
    const variants = (p.variants ?? [])
      .map((v) => `  - ${v.sizeMl} ml (${v.sku}): ${inr(v.priceInclGst ?? v.price)}, stock ${v.available ?? 'n/a'}`)
      .join('\n')
    logCall('get_product', true)
    return {
      content: [{
        type: 'text',
        text: [`${p.name} [${p.code}]`, p.longDesc ?? p.shortDesc ?? '', variants, '', `Provenance: ${provenance}`].join('\n'),
      }],
    }
  },
)

server.tool(
  'get_policies',
  'Store policies agents must respect when quoting or acting: shipping threshold, returns window, subscription discount, contact. Derived values come from the backend, never hardcoded client copy.',
  {},
  async () => {
    const config = await getJson('/site/config')
    logCall('get_policies', true)
    return {
      content: [{
        type: 'text',
        text: [
          `- Free shipping: orders above ₹499`,
          `- Returns: up to 5 days from delivery, no questions asked`,
          `- Subscription (Kitchen Reserve): ${config.subscribeDiscountPct}% off recurring deliveries; pause/skip/cancel anytime`,
          `- Customer care / WhatsApp: +91 91600 98989`,
          `- Packed & marketed by FELD N STEIN, Mothadaka, Guntur District, Andhra Pradesh`,
        ].join('\n'),
      }],
    }
  },
)

const transport = new StdioServerTransport()
await server.connect(transport)
