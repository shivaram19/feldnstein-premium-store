# 0037. In-house agentic UI testing: Playwright MCP + author/replay pattern (not Argus)

- Status: accepted

## Context

The owner surfaced [Argus](https://github.com/ownweights/argus) (agentic
visual UI testing: six-stage LLM pipeline on Playwright, local-first) and
asked for the efficient way to build this capability ourselves. A till-date
literature pass (`docs/research/agentic-ui-testing-literature.md`, 7 modules)
established the field's consensus:

1. Perception: accessibility-tree snapshots beat screenshot grounding for
   ~90% of steps (SeeAct → UGround line; Playwright MCP is the reference
   implementation).
2. Architecture: planner/executor/critic splits; agent output is evidence,
   never verdict — live-site reliability is far below benchmark scores
   (Online-Mind2Web; WebArena SOTA ~57%).
3. SE practice: agent AUTHORS tests, deterministic code REPLAYS them;
   hybrid libraries win (Meta FSE'24, LambdaTest Testμ'25, sdet.qa'26).
4. Security: browser agents reading untrusted pages need read-only
   defaults and policy gates (BrowseSafe, Brave/Comet disclosures;
   CVE-2025-54135 shows MCP configs are executable surface).

## Decision Drivers

- We already HAVE the agent: this session (Kimi) writes and runs browser
  probes daily; the missing piece is native browser tooling without
  throwaway puppeteer scripts.
- Every exploratory finding this session became a deterministic smoke
  check (icon-ligature guard, fold-peek measurements) — the author/replay
  pattern is already our de-facto workflow; formalize, don't rebuild.
- Argus duplicates the session agent behind a Go platform + requires a
  separate paid LLM key; adopting it adds a second agent to maintain.

## Considered Options

1. **Playwright MCP into the session + codify findings into smoke-test.mjs**
   — zero platform to build or host; rides the a11y-tree consensus; the
   smoke suite stays the deterministic gate. Chosen.
2. Adopt Argus (self-hosted) — well-designed but a second agent stack,
   needs Go 1.25 + provider key + its own dashboard; redundant with the
   session agent.
3. Stagehand for NL steps in CI — strongest scripted-NL option; deferred
   until CI needs agent-authored steps at run time (YAGNI today).
4. Vision-grounding models (UGround et al.) — our UI is semantic HTML;
   pixels unnecessary (revisit if canvas-heavy surfaces appear).

## Decision

- `@playwright/mcp` registered in `~/.kimi-code/mcp.json` (headless
  Chromium at `/usr/bin/chromium`, `TMPDIR` pointed at the big tmp dir —
  the /tmp tmpfs lesson). Effective from the next session start.
- Workflow contract: exploratory testing via MCP browser tools → any
  finding that must not regress becomes a deterministic check in
  `feldnstein-react/smoke-test.mjs` (or a backend test) in the same commit
  as its fix.
- Security posture per Module 5: browser agent runs read-only against
  pages with untrusted content; mutations only on our own origins with
  explicit intent; `mcp.json` edits are code changes (review + commit
  message), never drive-by.

## Consequences

- No new dependency in the repo; the capability lives in the dev loop.
- Smoke suite remains the only CI gate — LLM cost per CI run stays zero.
- Argus eval directory (`~/Documents/argus-eval`) is disposable.
- If CI ever needs agent-authored steps at run time, Stagehand is the
  pre-researched upgrade path (Module 7).
