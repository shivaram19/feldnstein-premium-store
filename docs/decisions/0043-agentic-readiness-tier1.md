# 0043. Agentic-readiness tier 1: JSON-LD parity, llms.txt, catalog MCP server

- Status: accepted

## Context

The agentic-commerce research (`docs/research/agentic-commerce.md`,
deep pass 2026-12-07) identifies the merchant-readiness layer as the part a
single-brand D2C store can act on now: agents reward stores that are
findable, understandable, comparable, trusted, and callable. Three concrete
gaps were found:

1. The storefront's static JSON-LD in `index.html` hardcodes four prices
   (₹625/600/800/800) — the exact feed/page **price-parity failure** the
   research (Inno Panda's agent-readiness mistake list) flags as a silent
   killer. Stale structured data is worse than none.
2. No `llms.txt` — now machine-audited by Lighthouse 13.3's Agentic
   Browsing category (May 2026).
3. No MCP surface. Shopify ships Storefront MCP by default and
   commercetools ships a Commerce MCP — a catalog MCP is becoming the
   expected machine interface; our `/site/products` + batch APIs already
   carry everything it needs.

## Decision Drivers

- Parity by construction: any structured data must derive from the same
  backend payload that renders the visible price — never a second source.
- Evidence-gated scope: GEO content gimmicks were explicitly skipped
  (C-SEO Bench NeurIPS 2025 failed to replicate the Princeton GEO paper);
  schema/llms.txt/MCP are the parts with practitioner consensus.
- The Quarkus build is offline-only (`.tools/jdk-21`, `mvnw -o`) so a
  Quarkus MCP extension cannot be added; a standalone Node MCP server
  reusing the existing npm toolchain is the honest fit.
- Security posture (AgentDojo, NeurIPS 2024): read-only tools only. No
  write-capable agent endpoints without tool-filtering defenses — deferred.

## Considered Options

1. Static JSON-LD only, hand-maintained — rejected: it is the status quo
   and it drifted the day prices changed.
2. Dynamic JSON-LD injected per PDP mount from the live `/site/products`
   payload (chosen for the PDP) + Organization/WebSite-only static schema
   (no prices) in index.html.
3. MCP server inside platform-backend (Quarkiverse MCP) — rejected: offline
   Maven cannot resolve the new extension.
4. Standalone Node MCP server (`platform-mcp/`, stdio transport) proxying
   the public site APIs (chosen): reuses the repo's npm toolchain, runs
   anywhere (dev laptop, droplet, CI), read-only tools.
5. Do nothing — rejected: the static stale prices actively misstate offers
   to any agent or crawler that reads them.

## Decision

Chosen options 2 and 4:

- **index.html**: static schema trimmed to Organization + WebSite (identity,
  zero price claims). Product/Offer with prices lives only in the dynamic
  PDP JSON-LD, built from the exact `sizes` array that renders PriceBlock —
  parity by construction.
- **llms.txt** in `feldnstein-react/public/`: brand summary, catalog
  pointer (canonical machine-readable JSON at `/site/products`), provenance
  claims (with the note that batch figures are admin-approved before
  publication), policies, contact.
- **platform-mcp/**: stdio MCP server with three read-only tools —
  `list_products`, `get_product` (with batch provenance incl. approved
  yield claims), `get_policies` — over the live API base (env-configurable,
  default the droplet). No cart/checkout exposure (AgentDojo posture).

AI assistance (Kimi) drafted options and code; the named human owner
(Rajneesh) is accountable.

## Consequences

- Prices in structured data can no longer drift: they are the render data.
- Any MCP client (Claude Desktop, ChatGPT, internal tools) can query the
  catalog with provenance.
- Two-way door: the MCP server is additive; write-capable tools (cart,
  UAP/ACP checkout later) are a documented future ADR once India rails open.
- The MCP server needs Node 18+ at runtime; documented in its README.
