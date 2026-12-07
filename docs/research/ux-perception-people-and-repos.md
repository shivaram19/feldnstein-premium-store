# UX perception & UI-fixing agents — people, repos, and what we glue

Date: 2026-12-07. Companion to `ui-perception-agents.md` (the papers) —
this one is indexed by *who ships what*, per the project rule: glue named
approaches, backed by their authors. Primary axis: **UI fixing** — the
pipeline must not only perceive defects but produce fixable, prioritized
output.

## 1. The industry anchor: Deque / axe-core — Wilco Fiers et al.

- **What they ship:** [axe-core](https://github.com/dequelabs/axe-core)
  (the accessibility engine inside Lighthouse, Playwright, Cypress — the
  de-facto standard); **Axe MCP Server** (Feb 2026, bundled with Axe
  DevTools) — the industry's own answer to "give agents accessibility
  skills": deterministic axe scans exposed as agent tools with
  "earlier fixes and faster delivery" as the stated goal.
- **Evidence:** WebAIM Million (2026 edition): six error classes cause
  ~96% of detected errors (low contrast, missing alt text, missing form
  labels, empty links, empty buttons, missing document language) — *all
  machine-findable by axe*. Automated tools catch 30–40% of *all* real
  issues (Jacar EAA review, 2026) — which is exactly why axe is the
  deterministic floor, not the ceiling.
- **What we glue:** axe-core directly into our audit pipeline (done this
  round — §4). Not the MCP server: we already run our own harness; we
  need the engine, not another server.

## 2. The agent-skill layer (community, 2025–26)

- **alan-ho/mcp-a11y-service** — MCP server auditing Figma designs *and*
  live pages via injected axe-core, returning concrete fix
  recommendations. Pattern worth copying: pair every violation with the
  selector + a suggested code change.
- **joe-watkins/accessibility-testing-mcp** and
  **PashaBoiko/playwright-axe-mcp** — Playwright+axe MCP servers with
  visual + JSON reports and remediation guidance (active through late
  2026). Same pattern, independent implementations — the convergence is
  the signal.
- **vasilyu1983's `qa-testing-accessibility` skill** (skillsdirectory,
  validated 2026-07) — a portable Claude/Codex skill encoding WCAG 2.2
  audit workflow + CI gate calibration policy. Proof that "UX audit" is
  now packaged as a *skill* — the unit our own doctrine already uses.
- **Ministry of Testing's agentic-qe** listing — "developer-focused
  accessibility agent delivering copy-paste ready fixes": the fix-first
  framing we adopt (a finding without a suggested edit is half a finding).
- **What we glue:** the *violation → selector → suggested fix* triple as
  our report format; skill-shaped packaging (our audit.mjs is already
  one file with one contract).

## 3. The aesthetics/perception skill line (frontier labs)

- **Anthropic — Rajasekaran, Wei, Bricken et al., "Improving frontend
  design through Skills" (Nov 2025):** named the failure mode
  ("distributional convergence" — the Inter/Roboto/purple-gradient "AI
  slop" aesthetic) and showed ~400 tokens of skill guidance measurably
  de-slop generated UI. Companion: **"Prompting for frontend aesthetics"**
  (Claude Cookbook, Oct 2025). *Glue:* our brand tokens (forest/ochre/
  serif) act as the anti-convergence skill — the CMS and component rules
  already enforce them; the VLM rubric (stage 4) will score against them.
- **Moonshot — Kimi K2.5 (Jan 2026):** visual coding + agent swarm; 76.8%
  SWE-Bench Verified. *Directly relevant:* we hold Kimi keys — K2.5-class
  endpoints are the leading candidate for our stage-4 VLM judge (probe
  vision support before wiring).
- **Zhipu — GLM-4.6V (2025, MIT weights):** screenshot→web-UI
  reconstruction *and editing* — the open-weights fallback for a
  self-hosted perception model (ShowUI-class, §papers doc).
- **Design2Code** (Si et al., NAACL 2025): the benchmark separating
  visual perception from HTML-programming skill — the evaluation grammar
  for any fix-generating agent we build.
- **"Design in the Browser" (2026, commercial):** point-at-element →
  plain-language instruction → Claude Code/Cursor applies the edit with
  a screenshot attached. The interaction pattern for the human-in-the-
  loop end of our pipeline.

## 4. What this changes in our pipeline (this round)

1. **axe-core joins the deterministic core** (`audit.mjs`): full-rule
   scan at both viewports; `critical`+`serious` violations enter the
   contract at max 0. This subsumes and extends our hand-rolled contrast
   check with the industry's 90+ rules — including the WebAIM-six.
2. **Report format becomes fix-oriented:** every finding carries
   selector + rule id + axe's own remediation help text — the
   copy-paste-ready pattern from §2.
3. **Stage-4 trigger sharpened:** probe our Kimi endpoint for vision
   (K2.5-class); if present, the VLM rubric (hierarchy/clutter/brand
   conformance per §3's anti-slop guidance) wires in behind the same
   report; GLM-4.6V self-host is the documented fallback.
4. **Regulatory clock noted, not panicked over:** EAA enforcement began
   2025; ~70% of US digital-accessibility suits target e-commerce
   (UsableNet 2026 tracking). The axe gate is the cheap 96%.

## Sources

1. dequelabs/axe-core; Deque, "Axe DevTools … includes Axe MCP Server",
   Feb 2026.
2. WebAIM Million, 2026 (six error classes ≈96%).
3. Jacar, "European Accessibility Act: the first year in practice", 2026
   (automation catches 30–40%; overlay critique).
4. UsableNet 2026 lawsuit tracking; EcomBack 2025 counts (3,948 suits).
5. github.com/alan-ho/mcp-a11y-service; glama.ai listings for
   joe-watkins/accessibility-testing-mcp, PashaBoiko/playwright-axe-mcp.
6. skillsdirectory.com, "qa-testing-accessibility" skill, validated
   2026-07.
7. Rajasekaran, P. et al., "Improving frontend design through Skills",
   Anthropic, Nov 2025; "Prompting for frontend aesthetics", Claude
   Cookbook, Oct 2025.
8. Moonshot AI, Kimi K2.5 release notes, Jan 2026.
9. Zhipu AI, GLM-4.6V (arXiv 2507.01006; MIT weights).
10. Si, C. et al., "Design2Code", NAACL 2025.
