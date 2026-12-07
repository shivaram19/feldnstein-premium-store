# UI perception agents — research base and pipeline design

Date: 2026-12-07. Question: can agents that *perceive* the rendered UI
(pixels, not just DOM) run verified experiment pipelines against the
feldnstein storefront? Answer: yes — with a strict layering rule learned
from the literature: **deterministic measurement first, model judgment
second, and model output never a verdict** (AGENTS.md §6).

## 1. The research landscape (verified to 2026-12-07)

### 1a. GUI grounding & perception models (the "eyes")

The field's trajectory, each step peer-reviewed or leaderboard-verified:

- **SeeClick** (Cheng et al., ACL 2024) — first strong screenshot→element
  grounding model; established ScreenSpot as the benchmark.
- **UGround** (Gou et al., ICLR 2025 *Oral*) — "Navigating the Digital
  World as Humans Do": universal visual grounding, no HTML/accessibility
  tree needed. The key result for us: pixels alone suffice for element
  localization at production accuracy.
- **ShowUI** (Lin et al., CVPR 2025) — one vision-language-action model;
  strong ScreenSpot scores at 2B params (small enough to self-host).
- **Aguvis** (Xu et al., ICML 2025) — unified pure-vision agents;
  autonomous GUI interaction without DOM access.
- **UI-TARS** (ByteDance/Qwen team, 2025) — native GUI agent model;
  current reference point on ScreenSpot-Pro.
- **OS-Atlas** (2024/25), **Magma** (Microsoft, 2025), **MMBench-GUI**
  (CVPR 2026) — the benchmark layer maturing: hierarchical evaluation
  across platforms.
- Known limits, also published: **ScreenSpot-Pro** (Li et al., 2025)
  shows accuracy collapses on high-resolution professional UIs (best
  models <50%); **"Are GUI Agents Focused Enough?"** (2026) shows
  semantic-level distractor injection degrades agents — the perception
  layer is adversarially fragile, which is exactly why it may *measure*
  but never *gate alone*.

### 1b. Agents that judge UX (the "experimenters")

- **UXAgent** (Lu et al., Amazon Science, CHI 2025 EA; ~106 citations in
  a year) — LLM agents simulate usability-study participants on a live
  website; validated against 16 professional UX researchers. The closest
  published system to "perception agents running experiments on our
  site." Key finding: simulated users reproduce *directional* findings of
  real studies, not effect sizes — so agent panels are hypothesis
  generators, not measurement instruments.
- **Prism-UX** (ACM 2025) — turns evaluative divergence between
  LLM judges into traceable design issues; formalizes "many cheap
  judges + traceability" over "one expensive judge."
- **Automatically Auditing the Open Skill Ecosystem** (ACL Findings
  EMNLP 2026) — combines screenshot-based visual evaluation with
  agent-based interaction for functional completeness; the audit-pipeline
  pattern in the wild.
- **Chart the Invisible** (arXiv, Oct 2026) — interactive perception for
  hidden-target exploration: agents that *scroll and reveal* before
  judging. Directly relevant to our below-the-fold sections.
- **Revisiting Observation Reduction for Web Agents** (arXiv, May 2026) —
  screenshot+planner pipelines remain competitive with DOM pipelines;
  coverage is a fast proxy for end-to-end success.

### 1c. The deterministic perception layer (no model at all)

- **WCAG 2.2** (W3C, 2023) — contrast ratios (1.4.3: 4.5:1 body, 3:1
  large), target size (2.5.8: ≥24×24 CSS px minimum; our doctrine uses
  40px per Fitts), focus visibility — all computable from rendered
  styles, zero model involvement.
- **Graphic-design attention prediction** (Jiang et al., arXiv 2407.02439,
  2024) — saliency models for design documents; the research base behind
  commercial "AI attention map" tools. Useful later; not required for v1.
- **Core Web Vitals** (Google) — CLS/LCP as perceptual-stability metrics;
  measurable in-page via PerformanceObserver.
- **Fitts (1954) / Hick–Hyman (1952)** — the psychophysical laws the tap
  -target and choice-count checks encode (see epistemic-map §1).

### 1d. What the literature says about *pipelines*

Across UXAgent, Prism-UX, and the audit papers, the replicated pattern:

1. **Capture** rendered states (screenshots at real viewports).
2. **Measure** everything computable (WCAG, geometry, vitals).
3. **Perceive** with models only where computation can't reach
   (hierarchy, clutter, brand recognizability) — structured output,
   multiple cheap judges, traceable disagreements.
4. **Compare against a baseline**, not an absolute ideal — regression
   detection is the reliable signal (same lesson as visual-regression
   tooling: Percy/Backstop lineage, 2015→).
5. **Human gate on baseline updates** — accepting a new baseline is a
   design decision, not a bot decision (Clark & Wilson again).

## 2. Our pipeline (ADR-0040)

```
scripts/ui-perception/
  audit.mjs        capture + measure + compare (deterministic core)
  baseline.json    the accepted perceptual contract (committed)
  artifacts/       screenshots + report per run (gitignored)
```

- **Stage 1 — Capture:** headless Chromium (puppeteer-core, system
  chromium), canonical viewports 375×812 and 1440×900, full-page and
  fold screenshots of the live-built storefront.
- **Stage 2 — Measure (deterministic, zero-model):**
  fold-cue peek (ticker visible ≥24px at 1440×900 and ≥24px at 375×812 —
  the measured contract from the height doctrine), tap-target sizes,
  WCAG contrast on key text (computed styles, relative-luminance formula
  from WCAG 2.x §1.4.3), horizontal overflow, CLS, rail-image load
  integrity, section order.
- **Stage 3 — Compare:** against `baseline.json` with tolerances;
  regression beyond tolerance → exit 1. `--update-baseline` requires a
  human commit (the Clark-Wilson gate).
- **Stage 4 — Perceive (pluggable, not yet wired):** VLM rubric scoring
  (hierarchy order, logo recognizability, clutter 1–5) via structured
  JSON, multiple judges per Prism-UX. Trigger to wire it: a
  vision-capable endpoint on our existing keys, or a self-hosted ShowUI
  -class 2B model. Until then the stage is documented, not faked.

## 3. Why this layering, in one paragraph

Every 2025–26 source agrees on the failure mode: VLM perception is
powerful but adversarially fragile (ScreenSpot-Pro collapse, distractor
injection) and non-deterministic; deterministic measurement is brittle
only to layout *change*, which is exactly what we want to catch. So the
model layer proposes ("this looks cluttered") and the deterministic layer
disposes ("peek dropped from 50px to 0px — fail"). That is AGENTS.md §6
with pixels.

## Sources (new this round; older ones in epistemic-map.md)

1. Cheng et al., "SeeClick", ACL 2024.
2. Gou et al., "UGround: Universal Visual Grounding", ICLR 2025 (Oral).
3. Lin et al., "ShowUI", CVPR 2025 (arXiv 2411.17465).
4. Xu et al., "Aguvis", ICML 2025 (arXiv 2412.04454).
5. Qwen/ByteDance, "UI-TARS", 2025 (arXiv 2501.12326).
6. Li et al., "ScreenSpot-Pro", 2025.
7. Lu et al., "UXAgent", CHI 2025 EA / Amazon Science (arXiv 2504.09407).
8. "Prism-UX", ACM DL 10.1145/3830398.3830622, 2025.
9. "Are GUI Agents Focused Enough? Automated Distraction via
   Semantic-level UI Element Injection", 2026.
10. "Chart the Invisible: Interactive Perception for Hidden-Target
    Exploration in GUI Agents", arXiv 2610.35237, 2026.
11. "Revisiting Observation Reduction for Web Agents", arXiv 2605.29397,
    2026.
12. W3C, WCAG 2.2, 2023.
13. Jiang et al., "Predicting visual attention in graphic design
    documents", arXiv 2407.02439, 2024.
