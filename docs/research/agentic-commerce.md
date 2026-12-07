# Agentic commerce — research landscape and what applies to feldnstein

Date: 2026-12-07

Agentic commerce = AI agents discover, compare, and complete purchases on a
human's behalf, with little or no manual checkout input. This doc maps the
till-date landscape (protocols, papers, measured data) and separates what a
single-brand D2C oil store should act on from what is platform-scale noise.

## The measured shift (why this is not hype)

- Adobe (Apr–May 2026): AI-referred retail traffic +393% YoY in Q1 2026; AI
  referrals converted 42% better than other traffic by March 2026, 54% by May
  — after converting 38% *worse* a year earlier ([Tidio summary](https://www.tidio.com/blog/shopping-bot/)).
- ChatGPT is ~20% of Walmart's referral traffic (Modern Retail/Digiday,
  Sept 2025, via [Elogic stats](https://elogic.co/blog/chatgpt-commerce-statistics/)).
- Morgan Stanley: 50% of online shoppers will use AI agents by 2030, ~25% of
  spend (via [OpenHermit](https://www.openhermit.com/blog/agentic-commerce-autonomous-shopping-2026)).
- x402 (Coinbase, HTTP-402 stablecoin protocol): 165M+ agent payments, ~$50M
  cumulative A2A USDC volume by April 2026 ([gigs.sh field guide](https://gigs.sh/blog/agent-to-agent-payments)).

## The protocol stack — four layers, eight live protocols

Trade coverage (Oct 2026) counts eight live protocols
([contracollective](https://contracollective.com/blog/agentic-payments-protocols-mastercard-visa-stripe-2026);
[Frenchy Digital framework](https://frenchydigital.com/blog/ai-agent-payments-protocols-2026)):

1. **Agent connectivity**: MCP (Anthropic, 2024), A2A (Google).
2. **Discovery & checkout**: ACP (OpenAI × Stripe, Sept 2025 — since Mar 2026
   focused on product discovery; merchants keep their own checkout
   [SEMROI status](https://semroi.net/blog/agentic-commerce)); UCP (Google,
   NRF Jan 2026).
3. **Authorization / audit trail**: AP2 (Google, 60+ partners, Sept 2025;
   donated to FIDO Alliance; v0.2 "human-not-present" Apr 2026; the only
   network-agnostic, fiat+stablecoin mandate format
   [RisingWave explainer](https://risingwave.com/blog/agent-payments-protocol-ap2-explained/)).
4. **Trust / identity**: Visa TAP (Trusted Agent Protocol, Apr 2025;
   Cloudflare-native), Mastercard Agent Pay (Agentic Tokens + Verifiable
   Intent — tokenizes the *intent*, not just the agent
   [Stellagent](https://stellagent.ai/insights/mastercard-agent-pay-agentic-tokens)).

India-specific: NPCI's **Unified Agent Protocol (UAP)** — agent registry and
verification on UPI rails, in development pending RBI approval
([ecorpit prep guide](https://ecorpit.com/npci-unified-agent-protocol-agentic-upi-payments-prep-2026/)).
For a Guntur D2C brand on UPI rails, UAP is the one to watch; AP2 is the
agent-builder default; the card-rail schemes matter only when card volume
justifies them.

## Academic grounding

- **WebArena** (Zhou et al., CMU, ICLR 2024): 812 realistic tasks incl. an
  e-commerce site; best agents 2023–24 scored ~14%; by 2026 leaderboards top
  ~71% vs human ~78% ([steel.dev registry](https://leaderboard.steel.dev/registry/benchmarks/webarena/)).
- **VisualWebArena** (Koh et al., ACL 2024): 910 visually grounded tasks —
  the ancestor line of our own UI-perception audit (screenshots + DOM
  grounding, deterministic evaluators) ([arXiv 2401.13649](https://arxiv.org/html/2401.13649)).
- **WebArena-Verified** (ServiceNow, 2026): human re-audit removing
  LLM-as-judge and substring matching — the same "models propose,
  deterministic disposes" lesson encoded in ADR-0040
  ([arXiv 2610.01491](https://arxiv.org/html/2610.01491v1)).
- **AdInject** (2026): adversarial ads achieve >60% attack success against
  web agents, ~100% in some settings — agent-facing surfaces are injection
  territory ([ResearchGate entry](https://www.researchgate.net/publication/384198289_VisualWebArena_Evaluating_Multimodal_Agents_on_Realistic_Visual_Web_Tasks)).
- **Threat reality**: Akamai/RH-ISAC (Jul 2026) — agent hijacking, synthetic
  identity fraud, and perfect human-mimicry bots making fraud signals
  unreadable ([Yahoo Finance](https://finance.yahoo.com/technology/ai/articles/akamai-research-commerce-becomes-epicenter-102800060.html)).

## The merchant-readiness layer (where feldnstein acts)

The consistent practitioner consensus ([wetheflywheel](https://wetheflywheel.com/en/agentic-commerce/),
[Inno Panda](https://innopanda.com/agentic-commerce-2026/),
[Agent Readiness Index](https://discovercx.com/research/agent-readiness-index)):
agents reward stores that are *findable, understandable, comparable, trusted,
and callable*:

1. **Clean structured data**: JSON-LD Product/Offer with stable IDs, exact
   price/stock parity between feed and page ([common mistakes list](https://innopanda.com/agentic-commerce-2026/)).
2. **Agent-readable surfaces**: `llms.txt` (now audited by Lighthouse 13.3's
   Agentic Browsing category, May 2026 — [guidance](https://www.getpassionfruit.com/blog/should-i-create-an-llms.txt-file-google-s-2026-guidance-explained)),
   `agents.md`, robots Content Signals, and — strongest — a **catalog MCP
   server** (Shopify ships Storefront MCP by default; commercetools ships a
   Commerce MCP — [Elogic readiness index](https://elogic.co/blog/b2b-ecommerce-ai-readiness-index/)).
3. **Callable checkout**: our `/shop` API (anonymous cart → checkout → demo
   payment) is already a machine-callable transaction surface — the
   ACP-era lesson ("merchants keep their own checkout") says this is an
   asset, not legacy.
4. **Trust signals agents can verify**: reviews with verified-buyer marks
   (ADR-0028 already does this), batch-level provenance (ADR-0041 — agents
   comparing cold-pressed claims can read the approved yield figures),
   clear policies in machine-readable form.
5. **Defensive posture**: WAF rules for agent traffic, per-agent rate limits,
   and prompt-injection hygiene on any agent-facing copy — AdInject shows
   the attack is cheap.

## What feldnstein should do (tiered, evidence-gated)

- **Now (cheap, compounding)**: JSON-LD Product/Offer on the PDP; llms.txt;
   a catalog MCP server over the existing `/site/products` +
   `/shop/products/{id}/batch` payload (our provenance + approved yield
   claims are exactly the "honest attributes" agents reward).
- **Next (when UAP or ACP-onboarding opens to Indian D2C)**: expose the
   checkout via the winning protocol; our cart/order API already speaks the
   right verbs.
- **Later**: agent-token payment rails (Agent Pay / TAP) — gated on card
   volume; agentic fraud monitoring fed by our ADR-0042 agent-runs store
   (per-check provenance auditing is the same discipline as transaction
   provenance).
