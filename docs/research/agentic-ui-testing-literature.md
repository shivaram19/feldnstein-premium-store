# Agentic UI Testing — Literature Synthesis (till Dec 2026)

Scope: academic papers and benchmark reports on LLM-driven browser/GUI agents,
organized into segregated modules. Compiled for the FELD·N·STEIN in-house
testing stack (ADR-0037). Every entry links the primary source.

## Module 1 — Benchmarks & Environments

The lineage every web-agent paper measures itself against:

| Paper | Venue/Year | Contribution |
|---|---|---|
| World of Bits / MiniWoB | ICML 2017 | First browser-task platform |
| MiniWoB++ | ICLR 2019 | Workflow-guided RL exploration |
| WebShop | NeurIPS 2022 | Simulated e-commerce, compositional instructions — closest domain to ours |
| [Mind2Web](https://arxiv.org/abs/2306.06070) | NeurIPS 2023 | 2,350 tasks, 137 real sites; generalist-agent framing |
| [WebArena](https://arxiv.org/abs/2307.13854) | ICLR 2024 | Self-hosted realistic sites; functional correctness scoring |
| VisualWebArena | ACL 2024 | Multimodal variant |
| WorkArena / WorkArena++ | 2024 | Enterprise/knowledge-work tasks |
| WebLINX | 2024 | Conversational web navigation, real-user demonstrations |
| WebCanvas | 2024 | Online evaluation, intermediate reward signals |
| OSWorld | NeurIPS 2024 D&B | Open-ended OS-level tasks (the computer-use benchmark) |
| [Online-Mind2Web](https://arxiv.org/abs/2504.01382) | 2025 | 300 tasks / 136 live sites; "An Illusion of Progress?" — finds web agents far weaker on live sites than static benchmarks suggest |
| BEARCUBS | COLM 2025 | Browsing tasks requiring no login — our exact use case |
| BrowseComp | 2025 | Information-seeking persistence benchmark |
| WebArena Verified / [WebArena-Pro](https://arxiv.org/html/2611.17955v1) | 2025–2026 | Reliability fixes: verified labels, multimodal, reproducible |

**Takeaway for us:** benchmark scores ≠ live-site reliability (Online-Mind2Web).
Trust our own deterministic checks over any agent's self-report.

## Module 2 — Agent Architectures & Reasoning Loops

| Paper | Venue/Year | Contribution |
|---|---|---|
| ReAct | ICLR 2023 | Reason+act interleaving — the base loop |
| Reflexion | NeurIPS 2023 | Verbal reinforcement from failed episodes |
| WebGPT | 2021 (OpenAI) | Browser-assisted QA, RLHF on browsing |
| [WebVoyager](https://arxiv.org/abs/2401.13919) | ACL 2024 | End-to-end multimodal agent; GPT-4V judge; 643-task eval set still used for agent-vs-agent comparisons |
| Agent-E | 2024 | Planner/executor split; skill library |
| AutoWebGLM | KDD 2024 | Compact-model web agent with HTML simplification |
| Go-Browse | ICLR 2026 | Exploration as training signal |
| [Budget-constrained study](https://arxiv.org/html/2606.15017v1) | 2026 | Memory/skill modules don't always pay for their tokens — measure before adding machinery |

**Takeaway:** the planner/executor/critic split (Agent-E, and Argus's six-stage
pipeline) is the converged architecture; a single unconstrained loop is
considered an anti-pattern in current work.

## Module 3 — Perception & Grounding (how agents "see" the page)

The module with the strongest consensus — **accessibility tree first, pixels
as fallback**:

| Paper | Venue/Year | Contribution |
|---|---|---|
| [SeeAct](https://arxiv.org/abs/2401.01614) | ICML 2024 | Two-stage: LLM plans on text, grounding model picks the element |
| Set-of-Mark (SoM) | 2023 | Overlay numbered marks on screenshots for visual reference |
| [UGround](https://arxiv.org/abs/2410.05243) | ICLR 2025 (Oral) | Universal pixel-level GUI grounding from synthetic web data; +20% absolute over prior grounding models |
| OS-Atlas / Aguvis | 2024 | Open GUI-grounding foundation models |
| [Self-evolutionary RL grounding](https://arxiv.org/html/2505.12370v1) | 2025 | Click-point accuracy improves via self-generated training loops |
| [TRAP benchmark](https://arxiv.org/html/2512.23128) | 2025 | Observation = task + a11y snapshot is the de-facto agent I/O contract |

Industry confirmation: Playwright MCP's `snapshotForAI` (a11y tree → run-local
element refs, stale refs rejected) is the reference implementation; multiple
2025–2026 engineering guides ("Accessibility Tree vs Screenshot", perea.ai;
Applitools TAU; AWS Plain English) converge on: a11y tree for ~90% of steps,
vision only for canvas/visual-only elements.

**Takeaway:** our stack (Playwright MCP) sits on the winning side of this
consensus. Vision grounding (UGround-class models) is a fallback we don't
need yet — our UI is semantic HTML by design (ADR-0025 Radix semantics).

## Module 4 — Test Generation & Self-Healing (the SE-venue literature)

| Paper | Venue/Year | Contribution |
|---|---|---|
| TestGen-LLM | Meta, FSE 2024 | LLM unit-test improvement at scale; measured acceptance pipeline (build → pass → coverage) |
| Engineering at Meta bug-catchers | 2024 | LLM-generated tests gated by deterministic filters |
| Google integration-test failure diagnosis | 2026 | LLM triage of E2E failures at CI scale |
| [AutoQALLMs](https://www.mdpi.com/2073-431X/14/11/501) | MDPI Computers 2025 | LLM + Selenium web-app testing loop |
| Leotta et al., AI-generated web E2E scripts | 2025 | Generation quality study for Playwright-class scripts |
| Multi-step test specifications from requirements | ACL Industry 2025 | NL requirements → structured test specs |

**Consensus pattern (also LambdaTest Testμ 2025, sdet.qa 2026):** agent
AUTHORS, deterministic code REPLAYS. Hybrid libraries win: stable core flows
as code, agent-generated tests for new/changed surfaces, agent exploration
for unknown-unknowns. Self-healing locators are accepted for maintenance but
must degrade to a failing test, never a silently-passing one.

**This is exactly our pattern:** smoke-test.mjs (deterministic replay,
36 checks) + session agent authoring new checks (icon-ligature guard, fold
peek measurements) + Playwright MCP for exploration.

## Module 5 — Security & Adversarial Robustness

| Paper / Disclosure | Year | Finding |
|---|---|---|
| Brave × Perplexity Comet disclosures | Aug/Oct 2025 | Hidden instructions in page content (incl. faint text in screenshots) steer browsing agents into exfiltration |
| [BrowseSafe](https://arxiv.org/abs/2511.20597) | 2025 | Prompt-injection benchmark in realistic HTML payloads |
| [Context/plan injection](https://arxiv.org/html/2506.17318v1) | 2025 | Plan injections bypass prompt-injection defenses on browser-use & Agent-E (3× ASR) |
| Memory corruption (Web3 agents) | 2025 | Corrupted agent memory > direct injection |
| [TRAP](https://arxiv.org/html/2512.23128) | 2025 | Task-redirecting persuasion attacks on web agents |
| Same-Origin Policy for agents (UW) | 2026 | Agents break web security assumptions; needs new isolation models |
| SecureWebArena / AgentVisor | 2025–2026 | Defense benchmarks; policy-gated execution |
| CVE-2025-54135 | 2025 | MCP config-file prompt injection (`.cursor/mcp.json`) — direct relevance: our `~/.kimi-code/mcp.json` is the same attack surface |

**Takeaway for us:** (1) browser agents that read untrusted pages must run
read-only by default (Argus's GET-only interception is the right shape);
(2) our own MCP config is executable surface — treat edits like code changes;
(3) never point an agent with mutation rights at pages containing untrusted
user content (our review section!) without a policy gate.

## Module 6 — Evaluation Methodology & Efficiency

| Paper | Year | Contribution |
|---|---|---|
| [Survey on Evaluation of LLM-based Agents](https://www.researchgate.net/publication/390038174) | 2025 | The taxonomy this document's modules follow |
| [Web-agent performance & efficiency survey](https://files.de-1.osf.io/v1/resources/vhn2c_v2/providers/osfstorage/6841a510723971713b85b457) | 2025 | 79 agents × 27 benchmarks; cost-per-success as first-class metric |
| An Illusion of Progress? | 2025 | Static-benchmark scores overstate live-web competence |
| Web Bench (Halluminate) | 2025 | Practical browser-agent leaderboard |
| AgentAtlas | 2026 | Process-level (step-quality) scoring beyond outcome pass/fail |
| WebArena leaderboard | live | Best ~57% (Dec 2025) — agents fail ~half of realistic tasks |

**Takeaway:** even state-of-the-art agents fail ~40–50% of realistic web
tasks. Agent output is evidence to verify, never a verdict — mirrors our
AGENTS.md rule "AI output is input, not decision" (§6).

## Module 7 — Frameworks & Reference Implementations

| Tool | Architecture | Note |
|---|---|---|
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | a11y-tree snapshots, ref-based actions | Our choice (ADR-0037); Microsoft's reference server |
| Stagehand (Browserbase) | a11y + act/extract/observe APIs, caching | Best scripted-NL hybrid; candidate if we want NL steps in CI |
| browser-use | a11y + XPath, LangChain | Most popular OSS agent loop; security-track-record cautionary tales |
| Skyvern | vision + LLM | Form-heavy legacy UIs |
| Claude/OpenAI Computer Use | screenshot + coordinates | OS-level; slowest, most general |
| Argus (evaluated) | 6-stage pipeline on Playwright | Good design; rejected as a dependency — duplicates the session agent (ADR-0037) |

## How the modules compose our stack

```
EXPLORE   Playwright MCP (Module 3 consensus: a11y-first) — session agent drives
AUTHOR    findings codified as deterministic checks (Module 4 pattern)
REPLAY    smoke-test.mjs in CI — 36 checks, zero LLM cost per run
TRUST     agent output = evidence, not verdict (Modules 1, 6)
DEFEND    read-only default, MCP config as code, no agent mutations on UGC (Module 5)
```
