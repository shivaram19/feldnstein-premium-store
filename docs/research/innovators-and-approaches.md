# Innovators in Agentic UI Testing — People, Approaches, and How We Glue Them

Compiled 5 Dec 2026. Companion to `agentic-ui-testing-literature.md` (module
numbers referenced below). Each entry: the innovator, their signature
approach, and the concrete artifact in the FELD·N·STEIN stack that adopts it
— attribution as design provenance, per the owner's "glue their approaches,
backed by them" directive (ADR-0037).

## A. Environment & Benchmark Thinkers (Modules 1, 6)

**Shuyan Zhou (CMU) — WebArena first author**
Approach: evaluate agents on *functional correctness* in realistic
self-hosted environments, never string-matching outputs.
→ Glued: our checks assert on live DOM/server state (server cart contents,
measured pixel geometry), never on "did the agent say it worked."

**Graham Neubig (CMU / All Hands AI)** — WebArena co-advisor, OpenHands
Approach: open, reproducible environments; agents are only as trustworthy as
the environment they were measured in.
→ Glued: smoke suite runs against OUR deployed origins (droplet API, real
builds), not mocks.

**Tao Yu & Tianbao Xie (HKU / XLang Lab)** — OSWorld
Approach: execution-based evaluation on real computers; state inspection
over transcript inspection.
→ Glued: post-condition checks read PostgreSQL/cart state via the API after
every browser flow.

**Alexandre Drouin & Maxime Gasse (ServiceNow Research)** — WorkArena, BrowserGym
Approach: one gym interface, many environments; enterprise-grade tasks.
→ Glued: our probes share one harness (`/tmp/shotter` → formalized probes),
one launch config, one evidence format.

## B. Agent Architecture Thinkers (Module 2)

**Shunyu Yao (Princeton → OpenAI)** — ReAct, Reflexion, WebShop, SWE-bench, τ-bench
Approach: interleave reasoning and acting; let environments verify, not the
model. τ-bench adds: pass^k reliability over single-run luck.
→ Glued: our verification re-runs flows (switch toggled → server re-read),
and smoke checks are repeatable, not one-shot.

**Carlos Jimenez, John Yang, Ofir Press, Karthik Narasimhan (Princeton)** — SWE-bench / SWE-agent
Approach: **Agent-Computer Interface (ACI)** — design the tools for the
agent, not just the prompt. Well-shaped tool surfaces beat bigger models.
→ Glued: Playwright MCP's ref-based action surface (ADR-0037) instead of
raw selectors — the ACI insight applied to our browser layer.

**Xingyao Wang (UIUC → All Hands AI)** — OpenHands; "The Danger of Overthinking"
Approach: agents must act, not ruminate — reasoning-action balance; also
SWE-Gym: train/verify in executable environments.
→ Glued: our probes are act-first (measure the DOM immediately); analysis
follows evidence, never precedes it (AGENTS.md §3.8 made operational).

**Chunqiu Steven Xia & Lingming Zhang (UIUC)** — Agentless
Approach: the counterpoint — a fixed, well-structured pipeline often beats
an agent loop; complexity must earn its place.
→ Glued: our CI gate is agentless (deterministic smoke suite); agents are
confined to exploration and authoring where they demonstrably add value.

## C. Perception & Grounding Thinkers (Module 3)

**Yu Su, Boyu Gou, Huan Sun (OSU NLP Group)** — Mind2Web, SeeAct, GPT-4V-Web-Agent, UGround (ICLR'25 Oral)
Approach: split "decide what to do" (language model over a11y/HTML) from
"find where to click" (grounding); UGround: train grounding on synthetic
web screenshots so pixel fallback needs no text hints.
→ Glued: a11y-tree-first exploration (Playwright MCP), vision only when the
tree is blind — our semantic-HTML components (ADR-0025 Radix) keep the tree
rich by construction.

**Xiang Deng (OSU)** — Mind2Web first author
Approach: generalist agents need diverse real-site training/eval — no
site-specific selectors.
→ Glued: our exploratory prompts describe intent ("toggle subscribe, verify
server state"), never selectors; selectors live only in codified tests.

## D. Test-Engineering Thinkers (Module 4)

**Meta test infrastructure team (Nadia Alshahwan et al.)** — TestGen-LLM, FSE 2024
Approach: LLM authors tests, but only deterministic filters (compiles,
passes, adds coverage) decide acceptance.
→ Glued: a finding becomes a smoke check only when it runs green repeatedly
in the suite — the agent's claim is never sufficient (AGENTS.md §6).

**Google test infrastructure** — LLM diagnosis of integration-test failures
Approach: LLMs triage failures (classify flake vs regression), humans fix.
→ Glued: when smoke fails, the agent diagnoses with evidence (screenshots,
network logs) before touching code — systematic-debugging skill.

**Jason Huggins** — created Selenium (2004) & Appium
Approach: the original "test through the real UI like a user" doctrine that
every tool since inherits.
→ Glued: everything we assert goes through the rendered page in real
Chromium — no shallow DOM-unit shortcuts for UX claims.

**Adam Carmi & Gil Tayar (Applitools)** — Visual AI
Approach: compare screens the way a human eye does (layout-aware), not
pixel-diff; root-cause the visual change.
→ Glued: our fold/alignment audits screenshot + measure geometry (px
positions) rather than diffing pixels — human-perception assertions.

**Titus Fortner** — Selenium project lead
Approach: pragmatic automation doctrine — automate what's stable, keep
tests honest about what they verify.
→ Glued: smoke checks each assert ONE named user-visible fact
("PASS — variant click updates headline price").

## E. Tooling & Platform Builders (Module 7)

**Pavel Feldman (Microsoft)** — created Playwright; Playwright MCP
Approach: deterministic browser control API first; then `snapshotForAI` —
an a11y-tree surface purpose-built for agents (run-local refs, staleness
rejection).
→ Glued: adopted as our exploration substrate (ADR-0037).

**Magnus Müller & Gregor Žunič (ETH Zürich)** — browser-use (YC W25, $17M Felicis)
Approach: DOM+XPath extraction loop that turns any LLM into a browser
agent; open-source velocity over platform lock-in.
→ Glued: proof that a thin agent-over-browser layer suffices — validates
building in-house instead of buying a platform.

**Paul Klein IV (Browserbase)** — Stagehand + agent infra ($67.5M raised)
Approach: three primitives (act / extract / observe) + caching so agent
steps become cheap replays; browsers-as-infrastructure.
→ Glued: our author→replay split mirrors act(cached)→replay; Stagehand is
the pre-researched upgrade if CI ever needs runtime NL steps.

**Anthropic & OpenAI computer-use teams** — screenshot+coordinate control
Approach: OS-level generality at the cost of speed and precision.
→ Glued: deliberately NOT used — Module 3 consensus says pixels are the
fallback, and our surfaces are semantic.

## F. Security Researchers (Module 5)

**Brave Software security team** — Comet/Perplexity disclosures (Aug & Oct 2025)
Approach: demonstrated indirect prompt injection via page content and even
faint text in screenshots; agentic browsers inherit all web attack surface.
→ Glued: read-only browser posture on any page with UGC (our reviews);
mutations only on explicit intent against our own origins.

**Kaijie Zhang et al.** — BrowseSafe (2025)
Approach: benchmark injections inside realistic HTML — defenses must be
tested, not assumed.
→ Glued: MCP config (`~/.kimi-code/mcp.json`) treated as executable code —
edits reviewed like any code change (CVE-2025-54135 is the cautionary tale).

## The glue, stated as one architecture

```
SEE      a11y-tree first           (Su/Gou OSU · Feldman/Microsoft)
THINK    act over ruminate         (Yao ReAct · Wang overthinking)
ACT      ref-based ACI             (Princeton SWE-agent)
VERIFY   environment state, not    (Zhou WebArena · Yu OSWorld)
         agent claims
AUTHOR   agent writes, filters     (Meta TestGen-LLM · Google triage)
         decide
REPLAY   deterministic, agentless  (Xia Agentless · Fortner pragmatism)
         in CI
DEFEND   read-only on UGC,         (Brave team · BrowseSafe)
         config-as-code
```

Every layer of the in-house stack now has a named lineage. When we extend
the stack, the question is "whose approach are we gluing, and where's their
evidence?" — not "what feels right."
