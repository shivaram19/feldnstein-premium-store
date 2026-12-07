# feldnstein-catalog-mcp

Read-only Model Context Protocol server for the FELD·N·STEIN store
(ADR-0043). Exposes the public backend APIs as MCP tools so any MCP client
(Claude Desktop, ChatGPT, internal scripts) can query the catalog with full
batch provenance.

## Run

```bash
npm install
npm start            # stdio transport — add to your MCP client config
npm test             # end-to-end client test against the live backend
```

Optional env:

- `FELDNSTEIN_API` — backend origin (default `https://168.144.181.10.sslip.io`)

## Tools

| Tool | What it returns |
|---|---|
| `list_products` | Live catalog: oils, variant sizes, GST-inclusive prices, sellable stock, current released batch |
| `get_product` | One oil's variants + batch provenance: press date, seed farmer, and — only when an administrator approved the batch's yield claim (ADR-0041) — the exact seed kg → oil ml figures |
| `get_policies` | Shipping threshold, returns window, subscription discount (derived from `/site/config`), contact |

## Posture

Read-only by design (AgentDojo, NeurIPS 2024: tool filtering is the defense
that preserves utility). No cart, no checkout, no write tools. Requires
Node 18+.
