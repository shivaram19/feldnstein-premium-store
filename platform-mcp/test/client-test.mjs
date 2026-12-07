/** End-to-end MCP client test: spawn the server over stdio, list tools,
 *  call each one, and assert the provenance contract (ADR-0043). */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const transport = new StdioClientTransport({
  command: process.execPath,
  args: ['src/server.mjs'],
  env: { ...process.env },
})
const client = new Client({ name: 'feldnstein-mcp-test', version: '1.0.0' })
await client.connect(transport)

let failures = 0
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) failures++
}

const tools = await client.listTools()
check('three tools exposed', tools.tools.length === 3, tools.tools.map(t => t.name).join(', '))

const catalog = await client.callTool({ name: 'list_products', arguments: {} })
const catalogText = catalog.content[0].text
check('list_products returns the live catalog', ['OIL-GN', 'OIL-SS', 'OIL-CN'].every(c => catalogText.includes(c)), 'three backend oils; sunflower has no backend entry by design')
check('list_products carries live prices', /₹[\d,]+/.test(catalogText))
check('list_products carries stock', /stock: \d+/.test(catalogText))
check('list_products carries batch codes', /batch \S+ \(pressed \d{4}-\d{2}-\d{2}\)/.test(catalogText))

const product = await client.callTool({ name: 'get_product', arguments: { code: 'groundnut' } })
const pText = product.content[0].text
check('get_product(groundnut) returns variants', /1000 ml|500 ml/.test(pText))
check('get_product returns batch provenance', /batch B-\d{4}-\d{3}/.test(pText), pText.split('Provenance: ')[1]?.slice(0, 120))

const bad = await client.callTool({ name: 'get_product', arguments: { code: 'olive' } })
check('unknown code errors gracefully', bad.isError === true && bad.content[0].text.includes('Known'))

const policies = await client.callTool({ name: 'get_policies', arguments: {} })
const polText = policies.content[0].text
check('policies carry subscription discount from backend', polText.includes('10%'))
check('policies carry shipping threshold', polText.includes('₹499'))

await client.close()
if (failures) { console.log(`\n${failures} failure(s)`); process.exit(1) }
console.log('\nMCP server: all checks passed')
