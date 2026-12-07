# Agentic commerce — research landscape and what applies to feldnstein

Date: 2026-12-07 · expanded deep/wide pass (protocols, papers, psychology,
law, security, India rails, measured data)

Agentic commerce = AI agents discover, compare, and complete purchases on a
human's behalf, with little or no manual checkout input. This doc maps the
till-date landscape and separates what a single-brand D2C oil store should
act on from platform-scale noise.

## The measured shift (why this is not hype)

- Adobe (Apr–May 2026): AI-referred retail traffic +393% YoY in Q1 2026; AI
  referrals converted 42% better than other traffic by March 2026, 54% by May
  — after converting 38% *worse* a year earlier ([Tidio summary](https://www.tidio.com/blog/shopping-bot/)).
- ChatGPT is ~20% of Walmart's referral traffic (Modern Retail/Digiday,
  Sept 2025, via [Elogic stats](https://elogic.co/blog/chatgpt-commerce-statistics/)).
- Morgan Stanley: 50% of online shoppers will use AI agents by 2030, ~25% of
  spend; McKinsey sizes agentic commerce at $3–5T globally by 2030
  ([OpenHermit](https://www.openhermit.com/blog/agentic-commerce-autonomous-shopping-2026);
  [European Business Magazine](https://europeanbusinessmagazine.com/business/agentic-commerce-when-ai-buys-on-your-behalf-who-pays-whos-liable/)).
- x402 (Coinbase, HTTP-402 stablecoin protocol): 165M+ agent payments,
  ~$50M cumulative A2A USDC volume by April 2026
  ([gigs.sh field guide](https://gigs.sh/blog/agent-to-agent-payments)).

## The protocol stack — four layers, eight live protocols

Trade coverage (Oct 2026) counts eight live protocols
([contracollective](https://contracollective.com/blog/agentic-payments-protocols-mastercard-visa-stripe-2026)):
MCP + A2A (connectivity), ACP + UCP (discovery/checkout), AP2
(authorization/audit), TAP + Agent Pay (trust), MPP (machine card payments).

- **ACP** (OpenAI × Stripe, Sept 2025; four REST endpoints + Shared Payment
  Token). Since March 2026: product-discovery focus, merchants keep their own
  checkout ([SEMROI status](https://semroi.net/blog/agentic-commerce)).
- **UCP** (Google, NRF Jan 2026): purchase completion through one open
  standard, launched alongside Google AI Mode shopping.
- **AP2** (Google, 60+ partners; donated to FIDO Alliance; v0.2
  "human-not-present" Apr 2026). The only network-agnostic, fiat+stablecoin
  mandate format; the agent-builder's default
  ([RisingWave explainer](https://risingwave.com/blog/agent-payments-protocol-ap2-explained/)).
- **Visa TAP** verifies the *agent*; **Mastercard Agent Pay** tokenizes the
  *intent* (Agentic Tokens + Verifiable Intent) — a genuinely different trust
  model ([Stellagent](https://stellagent.ai/insights/mastercard-agent-pay-agentic-tokens)).
- **x402** leads A2A volume today; **GENIUS Act** (US, signed Jul 2025)
  gives stablecoin settlement its regulatory frame from Jan 2027
  ([agentpaytrend](https://agentpaytrend.com/agentic-payments-delegated-trust-5-reasons/)).

## Agent capability — what agents can and cannot do today (papers)

- **WebArena** (Zhou et al., ICLR 2024): 812 realistic tasks incl.
  e-commerce; agents went from ~14% (2023-24) to ~71% (2026 leaderboards) vs
  human ~78% ([steel.dev registry](https://leaderboard.steel.dev/registry/benchmarks/webarena/)).
- **AssistantBench** (Yoran et al., EMNLP 2024; 214 time-consuming open-web
  tasks): no system exceeds ~26% accuracy; navigation on the open web remains
  the hard part ([benchmarkingagents.com](https://benchmarkingagents.com/assistantbench/)).
- **Shopping Companion** (EMNLP 2026 Findings): long-horizon
  preference-grounded e-commerce — even GPT-5 scores <70%; **add-on deals
  (multi-product coordination) collapse to 24–54%**
  ([papers.cool](https://papers.cool/venue/2026.findings-emnlp.1669@ACL);
  [arXiv 2603.14864](https://arxiv.org/html/2603.14864v1)).
- **WebArena-Verified** (ServiceNow, 2026): human re-audit removing
  LLM-as-judge — the same "models propose, deterministic disposes" lesson as
  ADR-0040 ([arXiv 2610.01491](https://arxiv.org/html/2610.01491v1)).

Synthesis: agents are good at *comparison, single-SKU reorder, and
structured-data lookups*; bad at *multi-item coordination, long-horizon
plans, and visually messy pages*. For feldnstein this means the
agent-shaped use case is **reorder/subscription replenishment** (Kitchen
Reserve) and **attribute-grounded comparison** (cold-pressed claims), not
discovery-driven merchandising.

## Getting cited — GEO/AEO, with the replication caveat

- GEO formalized by Aggarwal et al. (Princeton/Georgia Tech/AI2/IIT Delhi,
  KDD 2024, [arXiv 2311.09735](https://github.com/qq136692547-cmyk/geo-optimization-handbook/blob/main/methodology/07-academic-research.md)):
  targeted tactics (statistics, quotations, citations) lift AI-answer
  visibility up to 40% — **max, not average; biggest gains for low-ranked
  sites**.
- **Replication failure**: C-SEO Bench (NeurIPS 2025) confirmed almost none
  of it on live engines — 3 of 54 cases significant, none from the original
  GEO methods ([Vistrix Labs](https://vistrixlabs.agency/geo-paper-princeton-vs-replication/)).
- Practitioner consensus that *does* replicate: exact price/stock parity
  between feed and page, stable identifiers, JSON-LD with no silent errors,
  and citable facts agents can quote ([Inno Panda mistakes list](https://innopanda.com/agentic-commerce-2026/)).
- `llms.txt` is now machine-checked: Lighthouse 13.3 Agentic Browsing audit
  (May 2026) — [guidance](https://www.getpassionfruit.com/blog/should-i-create-an-llms.txt-file-google-s-2026-guidance-explained).

Honest position for feldnstein: structured data + honest attributes +
machine-readable policies are low-cost table stakes with plausible payoff;
GEO content gimmicks are unproven — skip them.

## Security — the agent-facing surface is attack surface

- **AgentDojo** (Debenedetti et al., ETH Spylab, NeurIPS 2024,
  [arXiv 2406.13352](https://arxiv.org/html/2406.13352v1)): benchmark of
  prompt-injection attacks/defenses on tool-using agents. Finding that
  matters: **tool filtering is the strongest defense while preserving
  utility; injection detectors degrade it**. Defense line: Spotlighting
  (Hines et al. 2024), PIGuard (ACL 2025), DataSentinel (game-theoretic).
- **AdInject** (2026): adversarial page content achieves >60% attack success
  against web agents (~100% in some settings)
  ([ResearchGate entry](https://www.researchgate.net/publication/384198289_VisualWebArena_Evaluating_Multimodal_Agents_on_Realistic_Visual_Web_Tasks)).
- **Akamai/RH-ISAC** (Jul 2026): commerce is now the #1 targeted vertical;
  agent hijacking, synthetic identities, human-mimicry bots
  ([Yahoo Finance](https://finance.yahoo.com/technology/ai/articles/akamai-research-commerce-becomes-epicenter-102800060.html)).
- Visa's threat analysis: **counterfeit storefronts engineered for agents** —
  the risk shift is from credential theft to *intent manipulation*
  ([patronusec](https://patronusec.com/en/agentic-payments-security-risks-by-role/)).

## Identity, reputation, and "Know Your Agent"

- KYA stack shipping in 2026: MCP-I (Vouched → Decentralized Identity
  Foundation, Mar 2026), ERC-8004 on-chain agent registry, SPIFFE/SVID
  workload identity, Microsoft Zero Trust for AI (ZT4AI, Mar 2026)
  ([idenhq](https://www.idenhq.com/en/blog/ai-agent-identity-management-2026);
  [AgentLux](https://agentlux.ai/blog/ai-agent-identity-why-cryptographic-credentials-matter-in-2026)).
- Academic caution: *Dissociative Identity* (arXiv 2605.30169) — LM agents'
  identity instability, behavioral non-stationarity, and absent sanction
  sensitivity decouple reputation signals from trustworthiness; **reputation
  mechanisms are premature for stateless agents**. Verify *authority chains*
  (who delegated what), not *reputation scores*.

## Law and liability — the rules are not written (yet)

- As of late 2026 **no jurisdiction has enacted agentic-commerce-specific
  liability law** ([Griner](https://griner.io/blog/agentic-commerce-is-live);
  [Chargeflow](https://www.chargeflow.io/blog/ai-agent-chargeback-liability)).
- The core collision: EU SCA ties authentication to a *human* (knowledge,
  possession, inherence); delegation to an agent does not fit. PSD3/PSR
  provisional agreement (27 Nov 2025) moves SCA risk-based and extends
  liability for Technical Service Providers — direction: deploying
  autonomous software does not dilute the deployer's accountability
  ([private.law wiki](https://wiki.private.law/en/agentic-payments);
  [Reply](https://www.reply.com/en/strategy-and-business-model-transformation/agentic-checkout-beyond-the-hype);
  [Ovra](https://getovra.com/blog/psd3-psr-agentic-payments-eu)).
- UK HM Treasury consulted (Jul 2026) on consent/authentication for agent
  transactions ([forson.co.uk](https://www.forson.co.uk/news)).
- Practical today: chargeback liability for agent purchases lands on
  **merchants**; McKinsey calls the structural novelty the "third actor
  problem" ([Xident](https://xident.io/blog/age-verification-agentic-commerce-ai-agent-checkout-2026/)).
  Feldnstein posture: keep human confirmation for high-value orders, log
  agent-signal provenance (ADR-0042 gives us an evidence trail for free).

## India rails — where feldnstein actually transacts

- **NPCI UAP** (Unified Agent Protocol): framework for AI agents paying via
  UPI prepared, pending RBI approval (Reuters via
  [The Paypers](https://thepaypers.com/payments/news/india-prepares-agentic-payments-rollout-on-upi-network);
  [appbrew timeline](https://www.appbrew.com/blogs/ai-agents-and-upi), Nov 2026).
- **ONDC** as the agentic network for Bharat: agentic catalogue, pricing and
  logistics over an open network without platform lock-in (₹68,400 cr GMV
  FY26; 18.4L sellers; 4.2 cr monthly transactions
  ([Deepak Bagada journal](https://deepakbagada.in/journal);
  [RichAutomate](https://richautomate.in/blog/whatsapp-ondc-kirana-seller-onboarding-india-2026))).
- **UPI Autopay** is the standing-instruction ancestor of agent delegation —
  the existing legal instrument our Kitchen Reserve subscriptions already
  resemble; when UAP opens, subscription replenishment is the natural first
  agentic flow.

## Consumer psychology — delegation is earned, not assumed

- Only **19% trust an AI assistant with everyday purchasing** vs 55% a human
  advisor; six in ten worry about losing control (EuroShop 2026,
  [trade coverage](https://www.euroshop-tradefair.com/en/media-news/euroshopmag/retail-marketing/ai-shopping-agents-between-acceptance-and-mistrust)).
  Yet 67% of Americans plan AI-assisted holiday shopping (Forter) and 54% of
  Gen Z want agents for regular essentials (Statista 2025) — willingness
  exceeds trust; the gap is the opportunity.
- Autonomy reshapes the trust calculus: perceived benefits drive acceptance
  of high-autonomy assistants, especially under scarcity; personalization
  concerns rise with autonomy
  ([arXiv 2510.04465](https://arxiv.org/html/2510.04465v3);
  [Galway](https://research.universityofgalway.ie/en/publications/consumer-acceptance-of-high-autonomy-ai-assistants-is-driven-by-p/)).
- Translation: agents (and their users) reward **verifiable** claims —
  verified-buyer reviews (ADR-0028), admin-approved batch figures
  (ADR-0041), farmer names, lab-test results — precisely the provenance
  assets feldnstein already publishes.

## What feldnstein should do (tiered, evidence-gated)

- **Now (cheap, compounding)**: JSON-LD Product/Offer on the PDP; llms.txt
  (Lighthouse-audited); a catalog MCP server over the existing
  `/site/products` + `/shop/products/{id}/batch` payload; keep feed/page
  price parity exact (our CMS-derived values already single-source this).
- **Next (when UAP/ONDC agent onboarding opens to Indian D2C)**: expose
  checkout via the winning protocol; UPI Autopay-backed Kitchen Reserve is
  the first agentic replenishment flow; our `/shop` cart API speaks the
  right verbs already.
- **Later**: agent-token payment rails (Agent Pay/TAP/UAP) gated on volume;
  agent-traffic WAF rules + tool-filtering defense posture if we expose
  write-capable agent endpoints; fraud monitoring fed by the ADR-0042 store.
- **Explicitly skipped (evidence says so)**: GEO content gimmicks
  (replication failed), agent reputation scores (premature per
  Dissociative Identity), building any protocol infrastructure ourselves
  (eight live standards, consolidation pending).
