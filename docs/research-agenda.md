# Kinesis: Research Agenda, Literature Map, and Experimental Plan

*Working document · Project `kinesis` · December 2026*

## 1. Thesis & Scope

**Central question:**

> **Can a video agent distinguish evidence it has not sampled, evidence its tools have measured incorrectly, and evidence that no additional observation can resolve — and choose the appropriate next action?**

Most video-QA evaluations collapse all three failure modes into a single wrong answer. **Kinesis** is a controlled motion-research lab paired with a minimal, reusable suite of video-inspection primitives designed to separate them cleanly:

1. **Primary deliverable (research artifact first):** Controlled synthetic experiments with pixel-exact ground truth, strict information-access boundaries, deterministic CV baselines, and an inspectable replay log — verified against a small, independently annotated real-video smoke set.
2. **Secondary deliverable (tool suite earned by evidence):** A lightweight, video-agnostic Python library (`kinesis_tools`) containing only the sampling, measurement, and diagnostic primitives that earn their keep in controlled evaluation. General-purpose packaging (extra learned backends, MCP server wrappers, broader UI) waits until the core measurement and reasoning claims hold up empirically.

---

## 2. Literature Map (2024–2026)

This map separates established results (which we reuse as baselines) from narrower, testable distinctions where Kinesis can contribute.

### 2.1 Adaptive Frame Sampling & Active Evidence Acquisition
- **VideoAgent** (2024) & **VideoTree** (2024): Memory- and hierarchy-based retrieval agents for long-form video QA.
- **FrameMind** ([arXiv:2509.24008](https://arxiv.org/abs/2509.24008)): RL-trained Frame-Interleaved Chain-of-Thought (FiCOT) with dynamic resolution sampling.
- **VideoBrain** ([arXiv:2602.04094](https://arxiv.org/abs/2602.04094)): Dual CLIP semantic retrieval + uniform dense interval sampling with behavior-aware rewards.
- **LensWalk** ([CVPR 2026](https://openaccess.thecvf.com/content/CVPR2026/papers/Li_LensWalk_Agentic_Video_Understanding_by_Planning_How_You_See_in_Videos.pdf)): Training-free reason-plan-observe loop (`Scan Search`, `Segment Focus`, `Stitched Verify`).
- **ActiveForager** ([arXiv:2611.24267](https://arxiv.org/abs/2611.24267)): Active video exploration incorporating dense sampling bursts and waiting policies.
- **Plan–Retrieve–Verify** ([DOI:10.1145/3767308.3836283](https://doi.org/10.1145/3767308.3836283)): Combines iterative evidence acquisition with abstention.

*Positioning:* Demonstrating that "scan broadly, then zoom into an interval" beats uniform sampling is already established. Kinesis treats adaptive interval zoom as a baseline and instead tests whether agents choose measurements with **mathematically known information value** (e.g., breaking aliasing or stopping when no permitted measurement can identify the world state).

### 2.2 Motion Priors & Visual Motion Prompting
- **TraceVLA** ([ICLR 2025](https://proceedings.iclr.cc/paper_files/paper/2025/file/8667f264f88c7938a73a53ab01eb1327-Paper-Conference.pdf)): CoTracker active-point polylines overlaid onto frames for robotic policies.
- **MotionSight** ([arXiv:2506.01674](https://arxiv.org/abs/2506.01674)): Compares multiple visual motion-prompting designs for VLMs.
- **Flow4Agent** ([arXiv:2510.05836](https://arxiv.org/html/2510.05836)): SeaRAFT optical-flow priors for temporal segmentation and motion-token pruning, including discussion of illumination and camera-motion confounds.
- **Time Blindness / SpookyBench** ([arXiv:2505.24867](https://arxiv.org/html/2505.24867v2)): Shows VLMs score ~0% on purely temporal noise patterns, jumping to 50–80%+ when Farnebäck motion boundaries are spatially overlaid.
- **MotionChain** ([ECCV 2026](https://eccv.ecva.net/virtual/2026/poster/4790)): Uses optical-flow variation to calibrate motion intervals and structures reasoning into `<time range, subject, motion, environment>` tuples.
- **Motion-as-Prompt (MaP)** ([arXiv:2608.11655](https://arxiv.org/html/2608.11655)): Tracks a dense grid across full-rate frames and draws inter-frame trajectory segments onto sampled frames, ablating sampling vs. trajectory marking at matched displayed-frame counts.

*Positioning:* Notice the subtle distinction MaP leaves open: its displayed-frame count is matched, but its trajectory marks are still computed from *intermediate full-rate frames*. Strict **source-observation provenance** (enforcing what frames any measurement tool was allowed to touch) plus counterfactual replay isolates representation value from hidden temporal access. Comparing encodings (flow overlays, tracks, XT kymographs, numeric summaries) is treated as a **supporting diagnostic** — useful only if models actually misread accurate CV measurements — rather than a standalone five-way leaderboard.

### 2.3 Motion Benchmarks & Temporal Stress Tests
- **TempCompass** ([arXiv:2403.00476](https://arxiv.org/html/2403.00476v2)), **MotionBench** ([project](https://motion-bench.github.io/)), **TOMATO** ([arXiv:2410.23266](https://arxiv.org/abs/2410.23266)), **RTime-QA** ([arXiv:2505.19125](https://arxiv.org/abs/2505.19125)), **SeeAoT** ([project](https://vision.cs.utexas.edu/projects/SeeAoT/)), **MoCentric-Bench** ([arXiv:2509.02807](https://arxiv.org/html/2509.02807)), and **REVEAL** ([arXiv:2602.11244](https://arxiv.org/abs/2602.11244)).

*Positioning:* These already prove VLMs struggle with raw temporal perception (e.g., >90% spatial vs. ~30% temporal anomaly detection on REVEAL). Kinesis uses synthetic ground truth not to re-prove VLM temporal weakness, but to **decompose error into missing source evidence, CV estimator error, and VLM interpretation error**.

### 2.4 Uncertainty, Abstention & Unreliable Visual Tools
- **VirtueBench** ([arXiv:2603.07071](https://arxiv.org/abs/2603.07071), CVPR 2026): Answerable vs. unanswerable long-video questions across frame-sampling levels; documents strong prompt sensitivity in refusal behavior.
- **TRAPSBench** ([arXiv:2608.13167](https://arxiv.org/html/2608.13167), COLM 2026): 1,404 matched procedurally generated physics pairs with single-change undeterminability; introduces PECS and shows hidden states encode answerability (~0.91 AUROC) while outputs rarely abstain.
- **SpatialUncertain** ([arXiv:2605.30557](https://arxiv.org/html/2605.30557)): Viewpoint-dependent observational uncertainty in 3D scenes.
- **Robust-TO** ([arXiv:2606.26904](https://arxiv.org/abs/2606.26904)): Confidence-aware tool orchestration for robust video understanding under degradation and blind tool trust.
- **VisualNoiseQA** ([arXiv:2610.07751](https://arxiv.org/abs/2610.07751)): Active reasoning with unreliable visual sensors.

*Positioning:* Robust-TO and VisualNoiseQA are direct neighbors on tool reliability, and VirtueBench/TRAPSBench are direct neighbors on abstention. Kinesis's defensible distinction is **physically grounded, pixel-exact counterfactual control**: generating pairs with verifiable estimator error, exact decoded-input equivalence where ambiguity is claimed, and controlled evidence-corruption interventions (accurate vs. misleading tool evidence crossed with accurate, absent, or misleading diagnostics).

---

## 3. Experimental Designs & Methodological Controls

### 3.1 Exp 0 — Rotating Particle Ring (Nyquist Calibration Fixture)

**Role:** Fast analytical unit test and calibration fixture (not a standalone research paper).

- **Exact physical model:** Rigid 2D rotation around a fixed center, constant angular velocity $\omega$, instantaneous exposure (zero motion blur), exact presentation timestamps, known speed bound $|\omega| < f_{\max}$ rev/s, and explicit rotational symmetry order $N$.
- **Identifiability bound:** Observations identify angular displacement modulo $360^\circ / N$. A sufficient uniform-sampling condition to avoid aliasing under $|\omega| < f_{\max}$ is:

$$f_s > 2 N f_{\max}$$

  Boundary cases ($f_s = 2 N f_{\max}$, exact $180^\circ/N$ step) are strictly ambiguous and must be labeled as such.
- **Decoded-input equivalence check:** Construct opposite-direction pairs whose *decoded* low-rate frames are pixel-identical (verifying no codec, blur, or subpixel-rounding leaks).
- **Controls required:**
  - *Numerical control:* Give the model the exact measured marker angles + timestamps as text/JSON without images. This separates visual marker-reading failure from misunderstanding aliasing math.
  - *Step-size tradeoff:* Remember that very short intervals (e.g., 33 ms) can shrink angular displacement below grain size or effective VLM spatial resolution. Test across a sweep of $\Delta t$, not just "smaller is better."
  - *Non-trivial active variant (deferred until after pilot):* For a single asymmetric ring with a fixed speed bound, always requesting the midpoint frame is a trivial dominant strategy. To test real adaptive reasoning later, vary symmetry order $N$, speed bounds, partial occlusions, request cost, and include unresolvable cases where extra permitted frames still cannot break aliasing.

---

### 3.2 Exp 1 — Brief Localized Reversal + Flash Distractor (Flagship Pilot)

**Role:** Primary experiment isolating evidence coverage, CV measurement quality, and VLM reading/selection judgment.

- **Stimulus design (5 s, 60 fps = 300 frames, drifting blue grains, localized 150 ms event):**
  - *Define onset cleanly at the simulation-transition level:* 9 displacement intervals at 60 Hz = 150 ms (note: 9 displayed frames span 8 inter-frame intervals).
  - **Two explicit trajectory families (critical leak prevention):**
    1. *Persistent-effect reversal:* Grains move at $+v$, reverse to $-v$ for duration $d$, then resume $+v$. Because this leaves a permanent positional lag of $-2vd$ relative to controls, widely separated frames can still leak the event.
    2. *Transient-only reversal:* Locally diverging trajectories that return smoothly to identical positions and velocities outside the event window, paired with matched **acceleration/deceleration controls without sign reversal**. Verify decoded frame equivalence outside the window (watch out for inter-frame video codec leakage — store canonical lossless frames for synthetic evaluation).
  - **Flash distractor balancing:** Randomize bright flash presence, timing, intensity, and spatial/temporal overlap **independently** of reversal presence — including flashes on negative (no-reversal) clips.
  - **Anti-shortcut controls:** Avoid density seams, boundary clipping, or particle respawning around the reversal pocket. Run single-frame, shuffled-frame, and time-reversed sanity checks to confirm no static artifact gives away the event.

- **Clean Experimental Decomposition (replacing confounded 4-way comparison):**

  Keep the 4 end-to-end system conditions from the original draft (`Uniform`, `Blind Adaptive`, `Restricted-Tools`, `Full-Clip Tools`) as **system-level baselines**, and pair them with a **frozen-schedule counterfactual ablation** that isolates causes cleanly:

  1. **Frozen-Schedule Representation Contrast** — Freeze an exact observation schedule $S$ (exact timestamps, crops, resolutions) and replay it into a *fresh* context under three modes:
     - `R`: raw observations from $S$ only.
     - `R + M_S`: identical raw observations + measurements computed **strictly from $S$** (enforced by API).
     - `R + M_F`: identical raw observations + the same measurement format computed from the **full 60 fps clip**.
     This separates *computation/representation gain at fixed source evidence* (`R` vs. `R + M_S`) from *additional temporal evidence at fixed display format* (`R + M_S` vs. `R + M_F`).
  2. **Selection-Policy Contrast** — Fix the reading protocol and vary only how $S$ is chosen:
     - Uniform 8 frames
     - Paired micro-bursts (e.g., 4 bursts × 2 adjacent frames = 8 frames; trades temporal coverage for local velocity measurability)
     - Blind adaptive search
     - Deterministic CV timeline peak selector
     - Agent-guided timeline selector

  *(Do not assume gains are additive across selection and representation; inspect interaction terms directly.)*

- **Mandatory Deterministic CV Baselines (run BEFORE spending VLM tokens):**
  Note that a constant-speed velocity reversal need not change flow *magnitude* or raw pixel difference much, whereas a signed local velocity-reversal timeline may solve the task almost completely on its own! Therefore, benchmark four no-VLM baselines first:
  1. Peak raw pixel-difference detector
  2. Peak brightness-normalized frame-difference detector (competitive baseline against flashes)
  3. Peak flow-magnitude detector
  4. Peak signed local velocity-change / reversal detector (Farnebäck, pyramidal LK, and PIV-style window correlation)

  Compare the VLM directly against the best deterministic detector. If the VLM only transcribes the peak timestamp of a detector that already solves the clip, record that honestly as a **preprocessing win**, not an agent-reasoning win.

- **Three Independent Budget Ledgers (never equate frames with plots):**
  Every run logs three separate ledgers:
  1. **Source observations accessed:** Exact set of `(frame_id, pts_ms)` read by *any* component (including timeline builders, normalizers, or slice selectors).
  2. **Model-visible payload:** Post-resize image dimensions, image tokens, text tokens, tool responses, and plots/legends.
  3. **Compute & cost:** Decode time, CV runtime, model API calls, end-to-end latency, and dollar cost.

---

### 3.3 Exp 2 — Crossing Streams & Controlled Tool Reliability (Phase 2)

**Role:** Test whether VLMs recognize and recover from physically grounded CV estimator failure.

- **Precise target definition (fixing terminology):**
  Do *not* call crossing parallel streams "divergence" — two counter-moving or superimposed constant-velocity layers each have zero mathematical divergence ($\nabla \cdot \mathbf{v} = 0$). Define the ground-truth target explicitly as **local motion multimodality** (angular dispersion / spatial overlap mask of two independently moving visible layers with specified support radius and velocity-separation threshold).
- **Separate scoring by identifiability:**
  - Score projected endpoint error (EPE) **only** on pixels with a unique visible, trackable correspondence.
  - Score overlapping multi-motion pixels separately via region IoU and layer-separation accuracy.
- **Hypotheses to test empirically (not assume upfront):**
  - *Dense optical flow (Farnebäck / RAFT):* May average, lock onto one layer, or produce noisy artifacts — measure actual estimator error against ground truth rather than assuming near-zero output.
  - *Point trackers (LK / PIV / learned trackers):* Identical grains can swap identities at crossings — measure track survival, endpoint error, and identity switches against private particle IDs.
  - *XT / YT spatiotemporal slices (kymographs):* Clean "X" patterns appear only when slice line orientation, motion vector alignment, occupancy, and temporal spacing cooperate. Never select a slice through the ground-truth crossing (that is an oracle leak); predeclare fixed slice grids or charge an explicit selection policy, and preserve true timestamp spacing on sparse slices so irregular gaps do not fabricate fake velocity kinks.
- **Controlled Reliability Intervention (2×3 factorial on fixed raw clips):**
  Cross **tool evidence quality** (`accurate measurement` vs. `corrupted/misleading measurement`) with **diagnostic metadata** (`accurate warning`, `absent`, `misleading warning`), plus a **deterministic reliability-gating baseline**. Measure whether diagnostics reduce harmful switches (`correct -> wrong`) without inducing blanket abstention (`correct -> abstain`) or blocking valid corrections (`wrong -> correct`).

---

### 3.4 Exp 3 — Camera Lateral Translation vs. Moving Depth Layers (Phase 3)

**Role:** Test physical identifiability and calibrated explanation under perspective geometry.

- **Corrected projection geometry:**
  - Use a **pinhole perspective camera** with fixed orientation translating laterally along $X$ (note: *lateral translation*, not a rotational *pan*, which produces zero translational depth parallax):

    $$x(t) = f \frac{X - C_x(t)}{Z}, \qquad \dot{x}(t) = -f \frac{\dot{C}_x(t)}{Z}$$

    Pure lateral translation at constant depth produces exact inverse-depth parallax without changing projected grain size (orthographic projection removes depth parallax and would break the identifiable task).
  - **Identifiable condition:** Perspective projection + stated static-scene and known camera-translation assumptions -> unique near–far ordering.
  - **Ambiguous condition:** Remove assumptions and construct alternative latent worlds (fixed camera + independently moving layers, or reversed depth with scaled velocities) that render the **exact same video pixels** (reusing the identical rendered frames wherever possible).
- **Separate the two questions:** *"Which layer is nearer?"* and *"Did the camera move?"* have different identifiability conditions and must be labeled and scored separately. A static background only resolves camera motion if its world-static status is known.
- **Prompt-shortcut control:** Do not make "prompt states assumptions = always answerable" and "prompt omits assumptions = always ambiguous" — a text-only model would ace that without looking at the video. Include clips where visual cues independently resolve or fail to resolve the question across both wording styles, and run a **prompt-only (no video) baseline**.

---

## 4. Evaluation Protocol & Statistical Rigor

1. **Primary metrics (never rely on a single composite):**
   - *Exp 1 (Detection & Timing):* Evidence coverage (did $S$ intersect the event?), recall within prespecified onset tolerance (e.g., $\pm 100$ ms), false-positive rate on matched controls (with and without flashes), and conditional onset error (reported *only* alongside recall so models cannot game onset error by answering only easy clips).
   - *Abstention & Epistemic Calibration:* Report [TRAPSBench](https://arxiv.org/html/2608.13167)'s PECS — $\mathrm{Acc} \times \max(0, \mathrm{AbsRec} - \mathrm{FalseAbs})$ — **only as a secondary summary**, always alongside its individual components: selective accuracy on answerable items, answer coverage, abstention recall, false abstention rate, and explanation proposition checklist scores (never rewarding vague hedging prose).
   - *Active tasks:* Explicitly distinguish three ground-truth states: (a) answerable from current evidence, (b) answerable via a permitted additional measurement, (c) unanswerable under all permitted measurements. Score acquisition policy and stopping policy separately so an agent cannot earn abstention credit after wasting its budget on useless frames.
2. **Prompt sensitivity controls:** Following [VirtueBench](https://arxiv.org/abs/2603.07071), evaluate at least two prompt variants — *neutral* and *explicitly permitting abstention* — and avoid mandatory `ambiguity` schema fields in the neutral variant so the schema does not prime refusal.
3. **Power, splits, and independence:**
   - **30 matched pairs (60 clips)** is a fast *pilot / debugging set* (worst-case 95% binomial CI on 30 positives is ~$\pm 18$ percentage points; ~$\pm 25$ points inside a 15-clip flash subgroup).
   - Prespecify the primary contrast before scaling, estimate paired discordance from the pilot to size the full sweep, compute **paired McNemar / seed-clustered bootstrap CIs**, and lock untouched **held-out scene seeds and parameter regimes**. Repeated LLM samples or alternate overlays of the same seed are never treated as independent trials.

---

## 5. Architecture & Tool-Suite Boundaries

### 5.1 Capability-Restricted Observation API (Anti-Leakage by Construction)

Never pass a raw `video_path` into restricted measurement tools. Enforce source provenance in the data boundary:

- **`ObservationSet` (immutable):** Holds only authorized decoded frames, exact presentation timestamps (`pts_ms`, never `frame_idx / nominal_fps`), spatial crop/coordinate transforms, and provenance IDs.
- **Restricted tools** accept *only* an `ObservationSet` and return artifacts stamped with the exact `source_observation_ids` and parameters used.
- **Full-video tools** require a separately granted `VideoHandle` capability that logs every decoded frame and timestamp to Ledger 1.
- **Decoupled payloads:** Numeric computation (`compute_*`), visualization (`render_*`), and VLM packaging (`format_*`) are separate functions so numeric-only, visual-only, and combined ablations are genuinely independent.

### 5.2 Renderer & Backend Pragmatism

- **Start with a deterministic 2D CPU renderer (NumPy / OpenCV):** For Exp 0, Exp 1, and Exp 2, a subpixel 2D CPU rasterizer outputting canonical lossless frames + private ground-truth JSON eliminates headless-browser/WebGL/GPU-driver non-determinism and codec artifacts.
- **Reserve Three.js** for the interactive portfolio replay viewer (replaying stored frames and traces, *not* re-rendering benchmark ground truth) and for genuine 3D geometry in Exp 3.
- **Start CPU-only for CV primitives:** Farnebäck dense flow, pyramidal Lucas-Kanade, **PIV-style window cross-correlation** (especially strong to test on dense identical grains), brightness-normalized frame differencing, and signed patch displacement. Sweep grain radius, density, displacement, contrast, and noise before selecting estimators. Add GPU/learned backends (RAFT/SeaRAFT, CoTracker) only against a documented failure mode.
- **Validate diagnostics as fallible measurements:** Forward–backward flow consistency can appear deceptively low on a *consistently wrong* aliased match, and estimated displacement looks small precisely when aliasing wraps around. Calibrate every diagnostic flag against ground-truth estimator error (precision/recall) before exposing it to a VLM.
- **Real-video MP4 hygiene from the start:** Support VFR via presentation timestamps, rotation metadata, duplicate frames, cuts, camera shake, exposure shifts, and decode errors. Keep units explicit (`px/s` on the image plane, never conflated with world speed).

### 5.3 Target Repository Layout

```text
kinesis/
├── docs/                  # Research agenda, experiment specs, pilot reports
├── kinesis_tools/         # Video-agnostic Python primitives (ObservationSet + VideoHandle)
│   ├── observations.py    # Immutable ObservationSet, VideoHandle capability, 3-ledger logger
│   ├── sampler.py         # Timestamped uniform, zoom, and micro-burst frame extraction
│   ├── detectors.py       # Pixel-diff, brightness-norm diff, signed velocity, PIV, Farnebäck, LK
│   ├── kymograph.py       # Timestamp-faithful XT/YT slices (fixed-grid or budgeted)
│   ├── diagnostics.py     # Fallible reliability estimators (luminance jump, FB error, correlation peak)
│   └── render.py          # Optional visual overlays (decoupled from numeric computation)
├── scenes/                # Deterministic 2D CPU generators (Exp 0–2) + later 3D Three.js (Exp 3)
├── experiments/           # Fresh-context eval runner, CV baselines, shortcut checks, scorers
└── viewer/                # Minimal local trace replay (expand after Milestone 1 gate)
```

---

## 6. Recommended Execution Plan (Decision-Gated)

**Phase 0 (active prerequisite):** Before building custom motion-inspection tools, we first run the blind executable-recreation baseline defined in [`docs/phase0-baseline-protocol.md`](phase0-baseline-protocol.md) (starting with rigid rotation across multiple Agent B models, paired with a known-dynamics control) to establish a reproducible quantitative motion failure worth fixing.

Once Phase 0 establishes a recurring gap, rather than building the full platform up front, follow the timing-first progression with **Exp 0 as a lightweight unit test** and an explicit **decision gate** before scaling:

### Stage 0 — Core Contract & Exp 0 Analytical Unit Test
- Implement `ObservationSet`, `VideoHandle`, 3-ledger logging, and the minimal 2D deterministic CPU renderer.
- Implement Exp 0 (rotating ring with exact symmetry order $N$, pixel-identical aliased pairs, numerical-angle control) as a **fast calibration fixture** — no large multi-model campaign yet.

### Stage 1 — Exp 1 Timing Pilot (30 Matched Pairs) + Deterministic CV First
- Generate **30 matched reversal / control pairs** covering both *persistent-effect* and *transient-only* trajectories, with balanced flash distractors on both positive and negative clips. Run static/shuffled/reversed shortcut checks.
- **Run deterministic CV baselines BEFORE spending VLM tokens:** raw diff, brightness-normalized diff, flow magnitude, and signed local displacement (Farnebäck, LK, PIV window correlation). Log true estimator error, evidence coverage, recall, and false-positive rate.
- **Run 1 capable VLM** on frozen schedules (`R`, `R + M_S`, `R + M_F`) with *one* compact timeline and *one* visual encoding, plus one interactive adaptive run. Compare the VLM head-to-head against the deterministic detector.
- Inspect every failure in a **minimal local replay view**, and run the exact same `kinesis_tools` primitives on a small, independently annotated **real-video smoke set** (positive + negative clips, frozen parameters).

### Decision Gate (after Stage 1)
Do not scale up blindly — let Stage 1 dictate Stage 2:
- **Outcome A — Classical CV solves the clip and the VLM adds nothing:** Publish that finding honestly, keep the lightweight detector, and move directly to **Exp 2 (controlled tool failure / crossing streams)** or **Exp 3 (physical identifiability)** where judgment and competing explanations are genuinely required.
- **Outcome B — Classical CV fails systematically on the regime (e.g., identical grains / flashes):** Characterize and fix the measurement layer (e.g., PIV correlation vs. learned RAFT/CoTracker) before benchmarking VLM reasoning.
- **Outcome C — CV extracts accurate signal, but the VLM misreads or ignores it:** *Now* a targeted representation study (quiver vs. tracks vs. XT kymographs vs. numeric summaries) has earned its place.

### Deferred Until After the Gate
- Full 5-representation sweep and multi-model frontier comparisons.
- Learned GPU backends (RAFT / SeaRAFT / CoTracker).
- Full interactive Three.js portfolio app and MCP server wrapping.
- Exp 3 (perspective lateral translation vs. depth layers) and larger power-sized sweeps.

---

## 7. Open Decisions Before Writing Stage 0 Code

1. **Primary VLM for the Stage 1 pilot:** Which single capable model do you want to run first in the frozen-schedule and adaptive pilot (e.g., a Gemini, Claude, or GPT frontier API model, or a local open-weight model)?
2. **Real-video smoke set:** Do you already have a specific domain of real MP4 clips you care about most (e.g., sports/ball motion, robotics/hand manipulation, UI/screen recordings, natural/crowd video) so our real-video smoke test reflects where you actually want `kinesis_tools` to be useful?
3. **Research vs. tool-first emphasis:** Does the "research artifact first, tool suite earned by evidence" ordering match how you want to steer `kinesis`, or is there a specific real-world video workflow you want the tools to support immediately?
