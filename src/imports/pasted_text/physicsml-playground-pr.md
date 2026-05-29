# Product Requirements Document
## PhysicsML Playground — An Interactive Learning Environment for Machine Learning in Physics

**Version:** 1.0  
**Date:** April 2026  
**Status:** Draft for Review  
**Target Audience:** High school students (grades 10–12) and early undergraduates  
**Estimated Learning Time:** ~200 minutes (structured as 6 modules)  
**Languages:** Korean (한국어) / English  

---

## 1. Executive Summary

PhysicsML Playground is a browser-based, fully interactive educational environment that teaches the principles of machine learning (ML) and their direct application to condensed matter physics problems. The experience is deliberately structured as a *playground* — a series of activities where students discover concepts through trial and error rather than passive reading.

The foundation of the project is a **fork of the TensorFlow Playground** (github.com/tensorflow/playground), extended with three new environments: an Ising model simulator, an ML-for-phases trainer, and a Hopfield network builder. A core design principle throughout is that every abstract concept — from gradient descent to the spin-glass energy landscape — must be made viscerally visible.

The intellectual spine of the product is the landmark paper *"Machine Learning Phases of Matter"* by Carrasquilla and Melko (Nature Physics, 2017; arXiv:1605.01735). Students will reproduce the paper's central result — training a neural network to detect a magnetic phase transition — without knowing it is a research result. This "rediscovery through play" is the emotional and pedagogical centerpiece of the experience.

---

## 2. Problem Statement

### Why is this hard to teach?

1. **ML courses ignore physics.** Standard ML curricula (TF Playground, fast.ai) are anchored to image classification or XOR gates. Students who want to understand ML in scientific contexts have no gentle on-ramp.
2. **Physics courses ignore ML.** Condensed matter physics is taught using Hamiltonians, partition functions, and Monte Carlo — all of which are opaque without prior exposure.
3. **The connection is profound and under-taught.** The formal equivalence between Hopfield networks and Ising spin glasses is one of the most beautiful results in physics and computer science — yet almost no undergraduate curriculum touches it before the third year.
4. **Existing tools are either too simple or too expert.** TF Playground is beautifully approachable but contains no physics. Jupyter notebooks on ML-for-physics are expert-level and cannot be casually explored.

### The Opportunity

The bridge between neural networks and statistical physics — specifically the Hopfield ↔ spin glass correspondence and the use of feedforward networks to classify phases — can be taught visually to motivated secondary students **if and only if** the right interactive environment exists. This product creates that environment.

---

## 3. Learning Objectives

By the end of the ~200-minute session, students should be able to:

| # | Objective | Module |
|---|-----------|--------|
| LO-1 | Explain how a neural network learns from data by observing decision boundary formation | Module 1 |
| LO-2 | Describe the concept of an "order parameter" using the Ising model as an example | Module 2 |
| LO-3 | Explain why a neural network can detect a phase transition without knowing the underlying physics | Module 3 |
| LO-4 | Describe Hebbian learning and how it stores "memories" in a weight matrix | Module 4 |
| LO-5 | Connect the Hopfield network energy function to the Ising Hamiltonian | Module 4 |
| LO-6 | Explain what "frustration" means in a spin glass and how it creates a rugged energy landscape | Module 5 |
| LO-7 | Describe at least one way ML is actively used in real physics research | Module 6 |

---

## 4. Product Architecture

### 4.1 Module Map (~200 minutes total)

```
[Landing / Language Select]
          │
    ┌─────▼──────────────────────────────────────────────────────────┐
    │ MODULE 1 — Neural Network Playground (20 min)                  │
    │ Fork of TF Playground: datasets, layers, activations            │
    │ Students feel: "the boundary appears as I add neurons"          │
    └─────┬──────────────────────────────────────────────────────────┘
          │
    ┌─────▼──────────────────────────────────────────────────────────┐
    │ MODULE 2 — The Ising World (30 min)                            │
    │ Interactive 2D spin lattice. Temperature slider → MC updates.   │
    │ Students feel: "it suddenly orders when T drops below Tc"       │
    └─────┬──────────────────────────────────────────────────────────┘
          │
    ┌─────▼──────────────────────────────────────────────────────────┐
    │ MODULE 3 — Can the Network See the Phase? (40 min)             │
    │ Generate Ising configs → label → train custom NN → visualize   │
    │ Students feel: "the network learned physics it was never told!" │
    └─────┬──────────────────────────────────────────────────────────┘
          │
    ┌─────▼──────────────────────────────────────────────────────────┐
    │ MODULE 4 — Hopfield Network Builder (40 min)                   │
    │ Draw a pattern → memorize → add noise → recall                 │
    │ Students feel: "it remembered my drawing even with noise"       │
    └─────┬──────────────────────────────────────────────────────────┘
          │
    ┌─────▼──────────────────────────────────────────────────────────┐
    │ MODULE 5 — Spin Glass and Frustration (30 min)                 │
    │ Frustrated triangle, rugged energy landscape explorer          │
    │ Students feel: "this is exactly why my Hopfield got confused"   │
    └─────┬──────────────────────────────────────────────────────────┘
          │
    ┌─────▼──────────────────────────────────────────────────────────┐
    │ MODULE 6 — The Big Picture (20 min)                            │
    │ Where ML meets physics today. Self-check. Certificate.         │
    └────────────────────────────────────────────────────────────────┘
```

### 4.2 Technical Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Core framework | TypeScript + Webpack (inherited from TF Playground) | Proven, fast in-browser |
| Visualization | D3.js (already in TF Playground) + custom SVG/Canvas | Rich real-time updates |
| Physics simulation | Pure JavaScript (no WebAssembly required) | Accessible on any device |
| ML computations | brain.js (in-browser neural net) | No server needed, privacy |
| Internationalization | i18next | JSON key-value, hot-switch |
| Styling | SCSS (inherited) + CSS variables for theming | |
| Testing / CI | Playwright (E2E) | Sprint verification |
| Hosting | Static site (GitHub Pages or similar) | Zero infra cost |

### 4.3 Repository Structure

```
physicsml-playground/
├── src/
│   ├── core/                  # Forked TF Playground core
│   │   ├── nn.ts              # Neural net primitives
│   │   ├── playground.ts      # Main app shell
│   │   └── dataset.ts         # Extended with physics datasets
│   ├── modules/
│   │   ├── ising/             # Module 2: Ising world
│   │   │   ├── lattice.ts     # Monte Carlo simulation
│   │   │   ├── renderer.ts    # D3 lattice drawing
│   │   │   └── order-param.ts # Magnetization calculation
│   │   ├── phase-classifier/  # Module 3: ML for phases
│   │   │   ├── generator.ts   # Ising config dataset generator
│   │   │   ├── trainer.ts     # brain.js wrapper
│   │   │   └── weight-viz.ts  # Weight heatmap renderer
│   │   ├── hopfield/          # Module 4: Hopfield builder
│   │   │   ├── network.ts     # Hebbian update, recall
│   │   │   ├── canvas.ts      # Draw-to-pattern grid
│   │   │   └── energy.ts      # E(state) computation
│   │   └── spinglass/         # Module 5: Frustration explorer
│   │       ├── frustrated.ts  # Frustrated triangle + SA
│   │       └── landscape.ts   # 2D energy landscape
│   ├── i18n/
│   │   ├── en.json
│   │   └── ko.json
│   ├── ui/
│   │   ├── nav.ts             # Module progress nav
│   │   ├── lang-switcher.ts   # EN/KO toggle
│   │   └── tooltip.ts         # Contextual help
│   └── tests/
│       └── e2e/               # Playwright test suite
├── playwright.config.ts
├── webpack.config.js
└── package.json
```

---

## 5. Module Specifications

---

### MODULE 1 — Neural Network Playground
**Duration:** ~20 minutes  
**Goal:** Students build intuition for layers, neurons, and gradient descent without any physics.  
**Base:** Direct TF Playground fork with minimal modifications.

#### 1.1 What Students Do

1. Open the app. Language selector is visible. Choose Korean or English.
2. The TF Playground-style canvas appears. A friendly guided tour (3 tooltip bubbles) walks the student through: "This is a neuron. This is a layer. This is the data."
3. Students are given 3 guided challenges (not free-form yet — guided to build intuition):
   - **Challenge A:** Make the network classify the "donut" dataset. Hint: try adding a hidden layer.
   - **Challenge B:** Why does the spiral dataset need more neurons? Watch the boundary become more complex as you add them.
   - **Challenge C:** Adjust the learning rate. What breaks? What heals?

#### 1.2 Key Visualizations

- Real-time decision boundary heatmap (from TF Playground, inherited)
- Loss curve graph updated each epoch
- **New:** "Neuron activation glow" — each neuron lights up proportional to its activation value for the currently selected data point
- **New:** "Weight matrix minimap" — a tiny heatmap below each layer showing current weights (normalized, color-coded)

#### 1.3 Learning Payoff

A pop-up reflection question at the end: *"What changed in the network that let it 'understand' the donut shape?"* Students write a one-sentence answer (saved locally, not graded). This reflection is referenced again in Module 3.

#### 1.4 UI Requirements

- Language toggle: top-right, persists across session
- Progress bar: shows "1/6 modules" 
- Challenge completion: subtle checkmark when loss < threshold
- Mobile-responsive (tablet minimum)

---

### MODULE 2 — The Ising World
**Duration:** ~30 minutes  
**Goal:** Students develop visceral intuition for phase transitions, order parameters, and temperature in a magnetic system.

#### 2.1 Physical Concept

The 2D ferromagnetic Ising model: a lattice of spins (σ = ±1) with Hamiltonian H = −J Σ σᵢσⱼ. At low temperature, spins align (ferromagnet). Above the Curie temperature Tc, thermal fluctuations destroy order (paramagnet). The exact Tc for a 2D square lattice is known analytically: kT/J ≈ 2.269.

#### 2.2 What Students Do

**Phase A — Manual Exploration (5 min)**
- Students see a 20×20 grid of spins. Each cell is a small colored square (blue = +1, red = −1).
- Temperature slider: 0 → 4 (in units of J/k).
- Click "Randomize" to set a random initial configuration.
- Click "Run" to watch Monte Carlo (Metropolis algorithm) unfold in real time.
- Students drag the temperature slider from low (2.0) to high (4.0) and back.
- **Discovery moment:** At T ≈ 2.3, the lattice snaps into mostly-one-color. Below this, it stays ordered. Above, chaos.

**Phase B — Magnetization Meter (10 min)**
- A live "Magnetization" gauge appears (|Σσᵢ| / N, range 0 to 1).
- "Susceptibility" chart: realtime plot of M vs. T as the student sweeps the slider.
- Students are asked: *"Find the temperature where the magnetization suddenly drops. Write it down."*
- Revealed: "You just found the Curie temperature! In real iron, this is about 770°C."

**Phase C — What Is the Network Seeing? (10 min)**
- Students switch to a 10×10 grid. Press "Capture Config" — the current spin state is saved as a 100-dimensional vector (one number per spin).
- They take 5 snapshots at T=1.0 (deep ordered phase) and 5 at T=3.5 (deep disordered phase).
- These 10 images are shown as pixelated thumbnails.
- **Cliffhanger question:** *"Could a computer look at these thumbnails and tell which phase is which? Let's find out in the next module."*

#### 2.3 Key Visualizations

- **Lattice renderer:** D3-based SVG grid, 20×20 or 40×40 cells, each cell colored by spin value. Smooth color transitions on each MC step.
- **Magnetization chart:** Rolling line chart, last 200 steps. Shows noisy fluctuations — natural, real data.
- **Phase diagram strip:** A horizontal strip below the slider showing "ORDERED" / "CRITICAL" / "DISORDERED" zones with the Tc line marked after the student discovers it.
- **Energy readout:** Live E/N display so students see energy decrease as the system cools.
- **Configuration thumbnail grid:** Small 10×10 pixel images of saved configs, each tagged with temperature label.

#### 2.4 Implementation Notes

- Metropolis MC in TypeScript, ~500 ms per visual sweep at 30fps
- Lattice size: 20×20 for exploration, 10×10 for "capture" mode
- Periodic boundary conditions
- Staggered spin updates (checkerboard) to avoid race conditions

---

### MODULE 3 — Can the Network See the Phase?
**Duration:** ~40 minutes  
**Goal:** Students train a neural network on Ising configurations and witness it learn to detect magnetic phase transitions — reproducing the central result of Carrasquilla & Melko (2017).

This is the emotional and intellectual peak of the experience.

#### 3.1 What Students Do

**Phase A — Generate a Dataset (10 min)**
- A new view appears: "Dataset Generator."
- Students choose: how many configurations to generate per temperature (slider: 10–100), and how many temperature steps (slider: 5–20).
- A preview grid shows 20 thumbnails of generated configs, color-coded by temperature.
- They press "Generate." A progress animation runs. ~200 configs are generated spanning T = 1.0 to T = 4.0.
- Labels: configs at T < 2.269 are labeled "ORDERED" (class 0); configs at T > 2.269 are labeled "DISORDERED" (class 1).
- *Educational note (tooltip):* "We're not telling the network what Tc is — just giving it raw spin configurations. Can it figure out the physics on its own?"

**Phase B — Build & Train the Classifier (15 min)**
- The TF-Playground-style network builder appears, but now the input is a flattened spin configuration (e.g., 100 inputs for a 10×10 lattice) instead of 2D coordinates.
- Students configure:
  - Number of hidden layers (suggested: 1–2)
  - Number of neurons per layer (suggested: 10–50)
  - Activation function (suggested: ReLU or tanh)
  - Learning rate
- They hit "Train." A live training animation shows:
  - Loss curve decreasing
  - Validation accuracy increasing
  - **Phase diagram panel:** As each test configuration is classified, its result is plotted on a T axis. Students watch the "decision boundary in temperature space" emerge — a vertical line near T ≈ 2.3.
- With a well-configured network, validation accuracy converges to ~95%.

**Phase C — X-Ray the Network (10 min)**
- After training, a "Weight Inspector" panel opens.
- **Input weight heatmap:** The weights from the input layer are reshaped back into the 10×10 lattice shape and displayed as a heatmap. Students observe: the weights look like a uniform checker pattern — the network has learned *magnetization* as the order parameter without being told.
- **Comparison:** Side by side: "What a physicist would compute" (magnetization formula) vs. "What the network learned" (weight map). They look nearly identical.
- Reflection prompt: *"The network was never told about magnetization or the Curie temperature. It discovered both on its own. What does this tell you about what neural networks actually learn?"*

**Phase D — Stress Test (5 min)**
- Students deliberately try to break the classifier:
  - Reduce training data to 20 configs: accuracy drops
  - Remove the hidden layer (logistic regression): accuracy stays high! 
  - Discussion tooltip: *"Turns out the problem is so well-structured that even a linear model works. This tells us the order parameter (magnetization) is linearly encoded in the raw spin configuration."*
  - Add a "confusing" dataset region near Tc: accuracy drops near the critical point (this is expected physics!)

#### 3.2 Key Visualizations

- **Dataset viewer:** Scrollable thumbnail grid, configs color-coded by label and temperature.
- **Training dashboard:** Loss + accuracy dual plot. Animated "epochs counter." Live "test accuracy" badge.
- **Phase diagram classifier output:** Horizontal bar at T axis; each test config plotted as a dot, colored by predicted class (blue=ordered, red=disordered). The phase boundary emerges as a vertical separation.
- **Weight heatmap:** The crown jewel visualization. Takes the first-layer weight vector, reshapes to lattice shape, renders as a diverging colormap. This map should look nearly uniform — physically meaningful because it reflects magnetization.
- **Comparison panel:** Left: the weight map. Right: manually computed average magnetization per site across all training samples. Labels: "What the network learned" vs. "What a physicist knows."

#### 3.3 Technical Notes

- Dataset generator: runs Monte Carlo for each (T, config) pair in the browser using a Web Worker to avoid UI freezes.
- Classifier: brain.js feedforward net. Input: flattened 10×10 = 100 floats (±1 normalized to 0/1). Output: 2 classes.
- Generation time: ~200 configs takes ~8s on modern hardware. Progress bar essential.

---

### MODULE 4 — Hopfield Network Builder
**Duration:** ~40 minutes  
**Goal:** Students build a Hopfield network from scratch, understanding Hebbian learning, energy minimization, associative memory, and its direct connection to the Ising model.

#### 4.1 Motivational Bridge

Opening text: *"In Module 3, you trained a feedforward network to classify phases. But there's a completely different kind of neural network — one that doesn't classify at all. It remembers. And it turns out to be physically identical to the spin system you've been playing with."*

#### 4.2 What Students Do

**Phase A — Draw and Memorize (10 min)**
- An 8×8 grid of cells appears. Each cell is white (spin = −1) or black (spin = +1).
- Students draw a simple pattern (number, letter, shape) using mouse/touch.
- They click "Memorize." The Hebbian learning rule is applied: W += σᵢσⱼ for all i,j.
- A visualization of the weight matrix (64×64, rendered as a heatmap) appears and updates.
- Students can memorize up to 5 patterns. Each new memorization updates the weight matrix.
- Tooltip: *"Just like neurons that fire together wire together — Hebb's rule directly encodes the pattern into the connections."*

**Phase B — Recall with Noise (10 min)**
- Students take one memorized pattern and click "Add Noise."
- A slider controls noise level (0%–50% of bits flipped).
- They click "Recall." The network runs synchronous updates, step by step.
- **Step-by-step animation:** Each neuron's state updates in sequence. Students can run one step at a time or watch it converge automatically.
- An "Energy meter" shows E decreasing with each step, converging to a local minimum.
- With <30% noise: the original pattern is recovered. With >40% noise: it may fail or snap to a wrong pattern.
- *Discovery:* "The network walks downhill on the energy landscape until it reaches a valley — that valley is a stored memory."

**Phase C — Energy Landscape (10 min)**
- Because 64 neurons is too high-dimensional to visualize, a toy 4-neuron version is introduced here.
- Students store 1–2 patterns in a 4-neuron Hopfield network.
- An interactive **3D energy landscape** is rendered (using a 2D projection via PCA of all 16 possible states), with each of the 2⁴ = 16 states shown as a point, height = energy.
- The stored patterns appear as deep valleys. Students can click on any state and watch "recall" follow the gradient down to the nearest valley.
- Tooltip: *"This is exactly the landscape you'd see in a spin glass system. The valleys are stable states. The question is: how many valleys are there, and are they all 'real' memories?"*

**Phase D — Spurious States (10 min)**
- Back to the 8×8 grid. Students store 3–4 patterns.
- They create a noisy version of pattern #1. Sometimes recall converges to pattern #1 (correct). Sometimes it converges to a "mixture" — a blob that doesn't look like any stored pattern.
- These are "spurious states" — local energy minima that are not stored patterns.
- *Key insight:* "This is why the Hopfield network has limited capacity (~0.14 × N patterns for N neurons). Beyond this, the landscape becomes so rugged with spurious states that recall fails."
- Connection to spin glass: *"If you set the weights randomly — like in a spin glass — you get nothing but spurious states. That's the disordered phase!"*

#### 4.3 Key Visualizations

- **Drawing canvas:** 8×8 grid with click/drag painting
- **Weight matrix heatmap:** 64×64 symmetric matrix, diverging color (blue = negative coupling, red = positive)
- **Recall animation:** Step-by-step bit-flip updates with "changed bits" highlighted in yellow
- **Energy trace:** Bar/line chart showing E vs. step, always monotonically decreasing
- **4-neuron 3D landscape:** D3 + custom 2D projection. Each of 16 states is a circle; stored patterns shown as deep blue wells; current state shown as a moving orange dot; "recall path" drawn as a trail of arrows
- **Spurious state detector:** After recall, check if result matches any stored pattern. If not, label it "SPURIOUS" in orange and show it as a new point in the energy landscape

---

### MODULE 5 — Spin Glass and the Rugged Landscape
**Duration:** ~30 minutes  
**Goal:** Students understand frustration, disorder, and why spin glasses are computationally hard — and feel the connection back to the Hopfield network failure modes in Module 4.

#### 5.1 What Students Do

**Phase A — The Frustrated Triangle (10 min)**
- Three spins arranged in a triangle. Each pair connected by an antiferromagnetic bond (J < 0: neighboring spins want to be *opposite*).
- Students try to manually satisfy all three bonds: ↑↓↑. But then the third bond is unsatisfied!
- No matter how they arrange the spins, one bond is always frustrated.
- Energy meter shows the minimum achievable energy.
- Tooltip: *"This is 'geometric frustration.' The constraints are contradictory. The system cannot find a perfect solution — only the least bad one."*

**Phase B — Scaling Up: The Random Spin Glass (10 min)**
- A 6×6 lattice with randomly assigned ±J bonds (both ferromagnetic and antiferromagnetic).
- Students try to minimize energy by clicking individual spins to flip them.
- They quickly realize there is no obvious pattern — the solution is not obvious.
- A "Simulated Annealing" button runs an automatic minimization:
  - High temperature first (lots of random flips)
  - Gradually cool down (fewer random flips)
  - Settles into a low-energy configuration
- Comparison: "Random search" vs. "Simulated Annealing" — SA almost always finds a lower energy state.

**Phase C — Energy Landscape Comparison (10 min)**
- Side-by-side energy landscape diagrams (schematic, not computed exactly):
  - **Left:** Ferromagnet — two deep valleys (all spin-up / all spin-down), smooth landscape
  - **Middle:** Ordered Hopfield — K valleys for K stored patterns, rest is flat
  - **Right:** Spin glass / Overloaded Hopfield — hundreds of shallow valleys, rugged terrain
- Students answer: *"Which landscape is hardest for gradient descent to navigate? Why?"*
- Connection back to Module 4: *"When you stored too many patterns and the network retrieved a spurious state, you were lost in the spin-glass landscape on the right."*
- Nobel moment: brief text panel — "In 2024, John Hopfield and Geoffrey Hinton won the Nobel Prize in Physics for their foundational work on neural networks. Hopfield's key insight was that neural networks and spin glasses are formally the same system."

---

### MODULE 6 — The Big Picture
**Duration:** ~20 minutes  
**Goal:** Students synthesize everything they've learned, understand where ML is used in active physics research, and leave with a sense of wonder.

#### 6.1 What Students Do

**Phase A — Real Research Reveal (5 min)**
- Students are shown the abstract of Carrasquilla & Melko (2017): "Machine Learning Phases of Matter."
- They realize: they just reproduced the central figure of a Nature Physics paper.
- Brief timeline: "When this paper appeared in 2016, it was a shock. No one expected a standard neural network — with no physics knowledge — to discover phase boundaries on its own."

**Phase B — Where Else Does This Work? (10 min)**
- An interactive "ML in physics" map showing 5 active research areas:
  1. **Phase classification** (what we did)
  2. **Quantum state tomography** — ML reconstructs quantum wavefunctions from measurements
  3. **Molecular dynamics** — ML potentials replace expensive quantum calculations
  4. **Particle physics** — ML event classifiers at the LHC
  5. **Gravitational waves** — ML signal detection at LIGO
- Each node expands to a 2-sentence description and a real paper citation.
- Students can click "I want to learn more" on any area → links to accessible review articles.

**Phase C — Self-Check (5 min)**
- 7 concept-check questions (one per learning objective). Multiple choice. Immediate feedback.
- Score displayed as a badge. Incorrect answers → brief explanation and pointer back to the relevant module.
- No passing grade — this is self-assessment, not evaluation.

#### 6.2 Key Visualizations

- "ML in physics" interactive node map (D3 force graph, expandable)
- A "you reproduced a Nature Physics result" celebratory animation (tasteful: a brief sparkle on the phase diagram from Module 3)

---

## 6. Internationalization (i18n)

### 6.1 Approach

All user-visible strings are externalized to JSON translation files (`src/i18n/en.json`, `src/i18n/ko.json`). The `i18next` library handles runtime string lookup. Language is stored in `localStorage` and persists across sessions.

### 6.2 Language Toggle

- A small pill button in the top-right corner: `EN | 한` 
- Switching language instantly re-renders all text without page reload.
- The default language is browser-detected (Korean if `navigator.language` starts with "ko", English otherwise).

### 6.3 Translation Scope

All strings are translated: labels, instructions, tooltips, error messages, reflection prompts, and concept-check questions. Math notation (e.g., H = −J Σ σᵢσⱼ) is not translated but is LaTeX-rendered via KaTeX for readability in both languages.

### 6.4 Known Challenges

Korean text is more compact per character but some UI elements (button labels, chart axis labels) may need to be widened. All layout elements should use fluid widths; avoid fixed-pixel text containers.

---

## 7. Accessibility and Device Support

- **Minimum screen:** 768px width (tablet)
- **Mouse/touch:** All interactions work with mouse or touch
- **No accounts required:** All state stored in `localStorage`
- **Offline capable:** Service worker caches all assets after first load
- **Color accessibility:** All colormap choices pass WCAG AA for colorblind users; spin states use both color (blue/red) and small +/− labels

---

## 8. Sprint Plan

The project is divided into 6 sprints, each corresponding to one module. Each sprint includes: implementation, integration testing, and Playwright E2E test authoring and execution.

---

### SPRINT 0 — Foundation (Infrastructure)
**Duration:** 3 days  
**Goal:** Fork TF Playground, add i18n, scaffold module navigation, set up Playwright.

#### Tasks

| # | Task | Owner Component |
|---|------|-----------------|
| S0-1 | Fork tensorflow/playground, clean up build system | Build |
| S0-2 | Replace dataset loader with extensible `DatasetRegistry` | core/dataset.ts |
| S0-3 | Add i18next, create `en.json` and `ko.json` scaffolds | i18n/ |
| S0-4 | Build language toggle component (top-right, persists) | ui/lang-switcher.ts |
| S0-5 | Build module progress navbar (6 steps, highlights current) | ui/nav.ts |
| S0-6 | Add responsive layout breakpoints | CSS |
| S0-7 | Set up Playwright configuration and first smoke test | tests/e2e/ |

#### Playwright Verification (Sprint 0)

```typescript
// tests/e2e/sprint0.spec.ts
test('language toggle switches UI text', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="module-title"]')).toHaveText('Neural Network Playground');
  await page.click('[data-testid="lang-toggle"]');
  await expect(page.locator('[data-testid="module-title"]')).toHaveText('신경망 플레이그라운드');
});

test('module nav renders 6 steps', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-testid="module-nav"] .module-step')).toHaveCount(6);
});

test('module nav highlights current module', async ({ page }) => {
  await page.goto('/module/2');
  await expect(page.locator('.module-step.active')).toHaveAttribute('data-module', '2');
});
```

**Sprint 0 Exit Criteria:** Language toggle works. Nav renders. All 3 Playwright tests pass.

---

### SPRINT 1 — Module 1: Neural Network Playground
**Duration:** 4 days  
**Goal:** Integrate TF Playground core into new shell; add neuron glow and weight minimap.

#### Tasks

| # | Task |
|---|------|
| S1-1 | Port TF Playground visualization loop into new module structure |
| S1-2 | Add "neuron activation glow" on selected data point |
| S1-3 | Add weight matrix minimap below each layer |
| S1-4 | Author guided Challenge A, B, C with tooltip bubbles |
| S1-5 | Add reflection input box with localStorage persistence |
| S1-6 | Translate all Module 1 strings to Korean |

#### Playwright Verification (Sprint 1)

```typescript
test('TF Playground renders canvas and loss curve', async ({ page }) => {
  await page.goto('/module/1');
  await expect(page.locator('canvas#main-canvas')).toBeVisible();
  await expect(page.locator('[data-testid="loss-chart"]')).toBeVisible();
});

test('adding a hidden layer updates network diagram', async ({ page }) => {
  await page.goto('/module/1');
  const layersBefore = await page.locator('.layer-column').count();
  await page.click('[data-testid="add-layer-btn"]');
  const layersAfter = await page.locator('.layer-column').count();
  expect(layersAfter).toBe(layersBefore + 1);
});

test('challenge A completion triggers checkmark', async ({ page }) => {
  await page.goto('/module/1');
  // simulate training until loss < threshold
  await page.click('[data-testid="run-btn"]');
  await page.waitForSelector('[data-testid="challenge-a-complete"]', { timeout: 30000 });
  await expect(page.locator('[data-testid="challenge-a-complete"]')).toBeVisible();
});
```

**Sprint 1 Exit Criteria:** TF Playground works in new shell. All 3 Playwright tests pass. Korean strings render correctly.

---

### SPRINT 2 — Module 2: The Ising World
**Duration:** 5 days  
**Goal:** Build the Monte Carlo Ising simulator with lattice renderer, magnetization chart, and config capture.

#### Tasks

| # | Task |
|---|------|
| S2-1 | Implement Metropolis MC algorithm (TypeScript, Web Worker) |
| S2-2 | Build D3 lattice renderer (20×20, smooth color updates) |
| S2-3 | Add temperature slider with real-time feedback |
| S2-4 | Build rolling magnetization chart (D3 line chart) |
| S2-5 | Add "phase diagram strip" that reveals Tc after discovery |
| S2-6 | Build config capture and thumbnail system |
| S2-7 | Add energy readout panel |
| S2-8 | Translate all Module 2 strings to Korean |

#### Playwright Verification (Sprint 2)

```typescript
test('Ising lattice renders 20x20 grid', async ({ page }) => {
  await page.goto('/module/2');
  await expect(page.locator('[data-testid="ising-lattice"] rect')).toHaveCount(400);
});

test('temperature slider changes lattice state', async ({ page }) => {
  await page.goto('/module/2');
  await page.click('[data-testid="run-btn"]');
  await page.waitForTimeout(2000);
  const initialMag = await page.locator('[data-testid="magnetization-value"]').textContent();
  await page.fill('[data-testid="temp-slider"]', '0.5');
  await page.waitForTimeout(3000);
  const finalMag = await page.locator('[data-testid="magnetization-value"]').textContent();
  expect(initialMag).not.toBe(finalMag);
});

test('config capture stores thumbnail', async ({ page }) => {
  await page.goto('/module/2');
  await page.click('[data-testid="run-btn"]');
  await page.waitForTimeout(1000);
  await page.click('[data-testid="capture-btn"]');
  await expect(page.locator('[data-testid="captured-configs"] .thumbnail')).toHaveCount(1);
});
```

**Sprint 2 Exit Criteria:** MC simulation runs at interactive speed. Magnetization chart updates live. Config capture works. All Playwright tests pass.

---

### SPRINT 3 — Module 3: Phase Classifier
**Duration:** 6 days  
**Goal:** Build the dataset generator, brain.js classifier trainer, phase diagram output, and weight heatmap.

#### Tasks

| # | Task |
|---|------|
| S3-1 | Build Ising config dataset generator (temperature sweep, Web Worker) |
| S3-2 | Integrate brain.js as the in-browser classifier |
| S3-3 | Build training dashboard (loss + accuracy plots) |
| S3-4 | Build phase diagram output panel (T-axis dot plot) |
| S3-5 | Build weight heatmap renderer (first-layer weights reshaped to lattice) |
| S3-6 | Build comparison panel (weight map vs. avg magnetization map) |
| S3-7 | Implement stress test mode |
| S3-8 | Translate all Module 3 strings to Korean |

#### Playwright Verification (Sprint 3)

```typescript
test('dataset generator produces correct count', async ({ page }) => {
  await page.goto('/module/3');
  await page.fill('[data-testid="configs-per-temp"]', '10');
  await page.fill('[data-testid="temp-steps"]', '10');
  await page.click('[data-testid="generate-btn"]');
  await page.waitForSelector('[data-testid="generation-complete"]', { timeout: 30000 });
  await expect(page.locator('[data-testid="dataset-thumbnail"]')).toHaveCount(100);
});

test('training converges and phase boundary appears', async ({ page }) => {
  await page.goto('/module/3');
  // Use pre-cached dataset to speed up test
  await page.evaluate(() => window.loadPrebuiltDataset());
  await page.click('[data-testid="train-btn"]');
  await page.waitForSelector('[data-testid="training-complete"]', { timeout: 60000 });
  const accuracy = parseFloat(
    await page.locator('[data-testid="accuracy-value"]').textContent()
  );
  expect(accuracy).toBeGreaterThan(0.85);
});

test('weight heatmap renders after training', async ({ page }) => {
  await page.goto('/module/3');
  await page.evaluate(() => window.loadPrebuiltDataset());
  await page.click('[data-testid="train-btn"]');
  await page.waitForSelector('[data-testid="training-complete"]', { timeout: 60000 });
  await page.click('[data-testid="weight-inspector-btn"]');
  await expect(page.locator('[data-testid="weight-heatmap"]')).toBeVisible();
  // Heatmap should have 100 cells (10x10 lattice)
  await expect(page.locator('[data-testid="weight-heatmap"] rect')).toHaveCount(100);
});
```

**Sprint 3 Exit Criteria:** Full train → classify → visualize pipeline works. Weight heatmap shows physically meaningful pattern (near-uniform positive values = magnetization). All Playwright tests pass.

---

### SPRINT 4 — Module 4: Hopfield Network Builder
**Duration:** 6 days  
**Goal:** Build the drawing canvas, Hebbian learning engine, recall animation, energy landscape for 4-neuron toy, and spurious state detector.

#### Tasks

| # | Task |
|---|------|
| S4-1 | Build 8×8 drawing canvas (click/drag, ±1 values) |
| S4-2 | Implement Hebbian learning (W += σᵢσⱼ, W diagonal = 0) |
| S4-3 | Build weight matrix heatmap (64×64) |
| S4-4 | Implement synchronous recall (sequential spin updates) |
| S4-5 | Build step-by-step recall animation with changed-bit highlights |
| S4-6 | Build energy trace chart (E vs. step) |
| S4-7 | Build 4-neuron toy network with interactive energy landscape |
| S4-8 | Implement spurious state detection and visualization |
| S4-9 | Translate all Module 4 strings to Korean |

#### Playwright Verification (Sprint 4)

```typescript
test('drawing a pattern and memorizing updates weight matrix', async ({ page }) => {
  await page.goto('/module/4');
  // Draw a simple vertical stripe pattern
  for (let row = 0; row < 8; row++) {
    await page.click(`[data-testid="cell-${row}-0"]`);
    await page.click(`[data-testid="cell-${row}-2"]`);
  }
  await page.click('[data-testid="memorize-btn"]');
  await expect(page.locator('[data-testid="patterns-stored-count"]')).toHaveText('1');
  await expect(page.locator('[data-testid="weight-matrix"]')).toBeVisible();
});

test('recall converges within 20 steps', async ({ page }) => {
  await page.goto('/module/4');
  await page.evaluate(() => window.loadPrebuiltPattern('checkerboard'));
  await page.click('[data-testid="memorize-btn"]');
  await page.click('[data-testid="add-noise-btn"]');
  await page.click('[data-testid="recall-btn"]');
  await page.waitForSelector('[data-testid="recall-converged"]', { timeout: 10000 });
  const steps = parseInt(
    await page.locator('[data-testid="recall-steps"]').textContent()
  );
  expect(steps).toBeLessThanOrEqual(20);
});

test('energy monotonically decreases during recall', async ({ page }) => {
  await page.goto('/module/4');
  await page.evaluate(() => window.loadPrebuiltPattern('vertical-stripes'));
  await page.click('[data-testid="memorize-btn"]');
  await page.click('[data-testid="add-noise-btn"]');
  await page.click('[data-testid="step-recall-btn"]');
  const e1 = parseFloat(await page.locator('[data-testid="energy-value"]').textContent());
  await page.click('[data-testid="step-recall-btn"]');
  const e2 = parseFloat(await page.locator('[data-testid="energy-value"]').textContent());
  expect(e2).toBeLessThanOrEqual(e1 + 0.001); // allow floating point
});
```

**Sprint 4 Exit Criteria:** Hebbian learning correct (confirmed by comparison to known weight formulas). Recall always monotonically decreases energy. Spurious states can be triggered and labeled. All Playwright tests pass.

---

### SPRINT 5 — Module 5: Spin Glass and Module 6: Big Picture
**Duration:** 5 days  
**Goal:** Build the frustrated triangle, random spin glass, simulated annealing, landscape comparison; build Module 6 research map and self-check.

#### Tasks

| # | Task |
|---|------|
| S5-1 | Build frustrated triangle interactive (3 spins, 3 bonds, energy display) |
| S5-2 | Build 6×6 random spin glass with manual flip interface |
| S5-3 | Implement simulated annealing visualization |
| S5-4 | Build energy landscape comparison panel (3 schematic views) |
| S5-5 | Build Module 6 research node map (D3 force graph) |
| S5-6 | Build self-check quiz (7 questions, localStorage score) |
| S5-7 | Build completion certificate |
| S5-8 | Translate all Module 5 and 6 strings to Korean |

#### Playwright Verification (Sprint 5)

```typescript
test('frustrated triangle always has at least one unsatisfied bond', async ({ page }) => {
  await page.goto('/module/5');
  // Try all 8 spin configurations
  for (const config of ['000', '001', '010', '011', '100', '101', '110', '111']) {
    await page.evaluate((c) => window.setFrustratedTriangle(c), config);
    const unsatisfied = parseInt(
      await page.locator('[data-testid="unsatisfied-bonds"]').textContent()
    );
    expect(unsatisfied).toBeGreaterThanOrEqual(1);
  }
});

test('simulated annealing finds lower energy than random', async ({ page }) => {
  await page.goto('/module/5');
  await page.click('[data-testid="random-search-btn"]');
  await page.waitForSelector('[data-testid="random-complete"]', { timeout: 15000 });
  const randomE = parseFloat(await page.locator('[data-testid="random-energy"]').textContent());
  await page.click('[data-testid="sa-btn"]');
  await page.waitForSelector('[data-testid="sa-complete"]', { timeout: 15000 });
  const saE = parseFloat(await page.locator('[data-testid="sa-energy"]').textContent());
  expect(saE).toBeLessThanOrEqual(randomE);
});

test('self-check quiz scores correctly', async ({ page }) => {
  await page.goto('/module/6');
  // Answer all questions with known correct answers
  await page.evaluate(() => window.answerAllQuestions('correct'));
  await expect(page.locator('[data-testid="quiz-score"]')).toHaveText('7/7');
});
```

**Sprint 5 Exit Criteria:** Frustrated triangle verified computationally. SA consistently outperforms random. Self-check scoring is correct. All Playwright tests pass.

---

### SPRINT 6 — Integration, Polish, and Performance
**Duration:** 4 days  
**Goal:** End-to-end integration testing, performance tuning, mobile testing, Korean translation review.

#### Tasks

| # | Task |
|---|------|
| S6-1 | Full E2E flow: navigate all 6 modules in sequence |
| S6-2 | Performance profiling: ensure each module hits 30fps on 2020-era hardware |
| S6-3 | Mobile/tablet responsive testing |
| S6-4 | Native Korean speaker review of all translated strings |
| S6-5 | Accessibility audit (WCAG AA, keyboard nav) |
| S6-6 | Loading states and error handling throughout |
| S6-7 | Create `prebuilt-datasets/` for fast E2E test runs |
| S6-8 | Final Playwright full regression suite |

#### Playwright Verification (Sprint 6 — Full Regression)

```typescript
test('full learning journey completes without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  
  await page.goto('/');
  for (let mod = 1; mod <= 6; mod++) {
    await page.click(`[data-testid="module-nav-${mod}"]`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-testid="module-content"]')).toBeVisible();
  }
  expect(errors).toHaveLength(0);
});

test('language switch mid-session preserves module state', async ({ page }) => {
  await page.goto('/module/2');
  await page.click('[data-testid="run-btn"]');
  await page.waitForTimeout(2000);
  const magBefore = await page.locator('[data-testid="magnetization-value"]').textContent();
  await page.click('[data-testid="lang-toggle"]');
  const magAfter = await page.locator('[data-testid="magnetization-value"]').textContent();
  expect(magBefore).toBe(magAfter); // simulation state preserved
});

test('Korean UI renders without text overflow', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-testid="lang-toggle"]');
  // Check all button labels fit their containers
  const buttons = await page.locator('button[data-testid]').all();
  for (const btn of buttons) {
    const box = await btn.boundingBox();
    const scroll = await btn.evaluate(el => el.scrollWidth > el.clientWidth);
    expect(scroll).toBe(false);
  }
});
```

**Sprint 6 Exit Criteria:** Full regression suite passes. No console errors in any module. Korean UI renders without overflow. 30fps on reference hardware confirmed.

---

## 9. Data and Privacy

- No user data is sent to any server.
- All state (language preference, module progress, reflection answers, quiz scores) is stored in `localStorage`.
- The dataset generation (Monte Carlo) runs entirely in the browser (Web Worker).
- The neural network training (brain.js) runs entirely in the browser.
- No telemetry, no analytics, no cookies beyond localStorage.

---

## 10. Open Questions / Risks

| # | Risk | Likelihood | Mitigation |
|---|------|-----------|------------|
| R1 | Monte Carlo simulation too slow on older devices | Medium | Lattice size cap at 20×20; Web Worker offloads from main thread |
| R2 | brain.js training takes >60s on low-end hardware | Low | Prebuilt datasets allow faster E2E tests; progress bar prevents abandonment |
| R3 | Weight heatmap is too uniform to be visually interesting | Low | Normalize and enhance contrast; add annotation arrows pointing to positive-weight region |
| R4 | Korean translation quality | Medium | Native speaker review in Sprint 6; crowdsourcing via GitHub Issues post-launch |
| R5 | Students skip to Module 6 without completing prerequisites | Low | Soft-lock: modules 3–6 show "complete previous modules" suggestion (not hard block) |
| R6 | Hopfield recall gets stuck in spurious state immediately | Low | Use "safe" default noise levels (20%); educational text frames spurious states as expected behavior |

---

## 11. Success Metrics

Since this is an educational product:

| Metric | Target |
|--------|--------|
| Module completion rate (all 6) | >70% of users who start Module 1 |
| Reflection answer length (Module 1) | >10 words (indicates engagement) |
| Self-check score (Module 6) | >80% scoring ≥ 5/7 correct |
| Phase classifier accuracy (Module 3) | 100% of students achieve >85% test accuracy if they use suggested hyperparams |
| Time-on-site (engaged) | >160 minutes median for completers |

---

## 12. Future Extensions (Post-v1)

1. **Convolutional phase classifier** — Extend Module 3 to use a CNN on larger (16×16) lattices; students see translation invariance emerge in filters.
2. **Quantum computing connection** — A Module 7 connecting Hopfield networks to quantum annealing (D-Wave) and adiabatic optimization.
3. **Boltzmann machine** — Extend Module 4 to show how adding temperature to Hopfield recall gives a Boltzmann machine and restricted Boltzmann machines (RBMs) used in deep learning.
4. **Student dashboard** — Optional teacher-facing view aggregating self-check scores across a classroom.
5. **Additional physics datasets** — Potts model (multi-state spins), XY model (continuous spins), Heisenberg model.

---

## Appendix A: Key Physics Reference

| Concept | Symbol | Module Used |
|---------|--------|-------------|
| Ising Hamiltonian | H = −J Σ σᵢσⱼ | 2, 4, 5 |
| Magnetization (order param) | M = (1/N) Σ σᵢ | 2, 3 |
| Curie temperature (2D square) | kTc/J ≈ 2.269 | 2, 3 |
| Metropolis acceptance | min(1, e^{−ΔE/kT}) | 2 |
| Hebbian learning rule | Wᵢⱼ = (1/N) Σ_μ ξᵢ^μ ξⱼ^μ | 4 |
| Hopfield energy function | E = −(1/2) Σᵢⱼ Wᵢⱼ σᵢ σⱼ | 4, 5 |
| Hopfield capacity | p_max ≈ 0.14 N | 4 |
| Spin glass Hamiltonian | H = −Σᵢⱼ Jᵢⱼ σᵢ σⱼ (Jᵢⱼ random) | 5 |

---

## Appendix B: Key Papers

1. **Carrasquilla & Melko (2017)** — "Machine learning phases of matter." *Nature Physics* 13, 431–434. arXiv:1605.01735. [THE central paper this product is built around]
2. **Hopfield (1982)** — "Neural networks and physical systems with emergent collective computational abilities." *PNAS* 79, 2554–2558. [The original Hopfield network paper]
3. **Sherrington & Kirkpatrick (1975)** — "Solvable Model of a Spin-Glass." *PRL* 35, 1792. [Spin glass theory]
4. **Mehta & Schwab (2014)** — "An exact mapping between the variational renormalization group and deep learning." arXiv:1410.3831. [Deeper physics-ML connection, for Module 6]
5. **Hopfield & Hinton (2024)** — Nobel Prize in Physics. [Motivational anchor for students]
