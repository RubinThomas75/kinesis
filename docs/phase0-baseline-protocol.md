# Kinesis Phase 0 — Can an agent recreate motion from video alone?

*Baseline experiment protocol · Project `kinesis` · December 15, 2026*

Give a fresh agent a 5-second video of a moving particle cloud. Ask it to write a standalone JavaScript simulation that looks and moves the same way — and keeps running for 7 seconds (including 2 private held-out continuation seconds). Play the two videos side by side. Does the cloud rotate in the right direction, around the right point, at the right speed? If it starts in sync, how far apart are the animations five seconds later?

**The first milestone is to find a reproducible failure worth fixing.** Start with one motion at a time. Build the generator, blind task, sandboxed runner, and independent scorer first. Defer custom video-inspection tools until we know where agents actually struggle. A strong baseline is a useful finding too.

---

## 1. What the baseline establishes

The working hypothesis is that frontier models can often reproduce the appearance and broad category of a motion while missing its quantitative dynamics — a convincing vortex spinning at the wrong rate, or an oscillating cloud drifting out of phase.

The baseline measures the full path from video input to executable recreation. Because a poor score alone cannot separate missed frames, misread movement, wrong inferred equations, or buggy code, we pair every blind run with a **known-dynamics control** before deciding what tools to build.

This serves as **Phase 0** ahead of [`docs/research-agenda.md`](research-agenda.md). Once Phase 0 establishes recurring quantitative failures across independent scenes, follow-up experiments test whether frame access, agent-written scripts, or targeted Kinesis measurements close the gap.

---

## 2. Roles and isolation

| Role | Inputs and responsibilities | Output |
| --- | --- | --- |
| **Agent A (generator author)** | Defines seeded motion families and analytic solutions. A fixed deterministic program samples parameters and renders each trial. | Delivered 5 s MP4, matched `B0-frames` PNG sequence, private 7 s reference states, seed, parameters, SHA-256 hashes |
| **Agent B (reconstructor)** | Starts in a fresh context per trial and per model. Receives only the visual input, neutral prompt, and public `Simulation` interface — zero filesystem/code/search/execution tools. | One standalone JS implementation |
| **Independent evaluator** | Executes reference and submitted simulations in an isolated sandbox on the exact same 60 fps clock, scores against the private answer key, and renders a synchronized 7 s replay. | Machine-readable metrics, validity checks, synchronized side-by-side MP4 |

- **Strict blind hygiene:** Opaque filenames (`trial_0001.mp4`), stripped container metadata, SHA-256 archived hashes. Private source, seeds, ground truth, prior trials, and evaluator feedback never enter Agent B's context.
- **Frozen scorer:** Freeze scoring code and verify all 4 scorer self-tests before collecting pilot results. Visual inspection informs follow-up diagnosis, never the score.

---

## 3. The 30-clip pilot (starting with rigid rotation)

| Family | Ground-truth law | Variation (10 clips each) | Primary dynamics to inspect |
| --- | --- | --- | --- |
| **Linear translation** | \(p(t) = p_0 + v t\) | 15–45 px/s, varied headings | Direction, speed, displacement (margin-checked for full 7 s so zero particles clip) |
| **Rigid rotation** *(first end-to-end trial)* | \(p(t) = c + R(\omega t)(p_0 - c)\) | 0.4–1.6 rad/s, both signs, varied centers | Signed rate \(\omega\), center \(c\), accumulated angular drift |
| **Horizontal oscillation** | \(x(t) = x_0 + A \sin(2\pi f t + \phi)\) | 30–90 px amplitude, 0.4–1.2 Hz, varied phase | Amplitude, frequency, phase, turning points |

### Rendering and stimulus contract
- **Canvas & particles:** 1,000 equal-sized blue grains on pure black, `1280 × 720`, `60 fps`, fixed camera, zero motion blur.
- **Strongly asymmetric constellation:** Built from distinct, visibly separated clusters at varied radii and angles around the motion region so orientation and accumulated angular drift are unambiguous (not a radially symmetric disk). Zero clipping, respawning, or wraparound across the full **7.0 s**.
- **7 s generated, 5 s delivered:** Generate 7.0 s (`420` frames, `t = 0, 1/60, ..., 419/60`). Encode *only* the first 5.0 s (`300` frames) as the delivered MP4 (stripped metadata, deterministic H.264/yuv420p). Retain seconds `5.0–7.0` privately for continuation scoring, and keep canonical lossless reference trajectories.

---

## 4. The blind task & multi-model input matrix

### Neutral prompt (identical across families and models)

> Recreate the attached particle animation as accurately as possible. Match its spatial layout at t = 0, motion, timing and appearance. Return a standalone JavaScript simulation implementing the supplied interface. The harness will render your particles. Your simulation must keep running for at least seven seconds. Do not embed the video, replay extracted frames or access external assets. Return your implementation in one submission.

### Public interface contract

```typescript
type Particle = { id: number; x: number; y: number };

interface Simulation {
  initialize(seed: number, width: number, height: number): void;
  particlesAt(tSeconds: number): Particle[];
}
```

- **Coordinates:** Pixels, top-left origin `(0, 0)`, `+x` rightward, `+y` downward. (Positive \(\omega\) rotates **clockwise** in screen coordinates.)
- **Clock & purity:** `tSeconds = 0` is the first frame of the delivered clip. `particlesAt(tSeconds)` must be a **pure function of `tSeconds`** (no stateful frame-to-frame integration that depends on call history).
- **IDs & `seed`:** Each `id` must track the same physical grain across all timestamps within a run (`id`s need not match the reference IDs). Reproduce the observed initial spatial constellation at `t = 0`; use `seed` only for deterministic local grain scatter within clusters.
- **Sandboxed execution:** Submissions execute in an isolated Node sandbox with no filesystem/network/process access and strict per-run CPU/memory timeouts.

### Multi-model Agent B conditions (solving the 1 fps Nyquist trap)

Native video APIs vary across providers — several default to ~1 fps internal sampling (Nyquist = `0.5 Hz`), which aliases `0.4–1.2 Hz` oscillation while leaving `0.4–1.6 rad/s` rotation unaliased. To keep cross-model comparisons fair:

- **`B0-frames` (matched input across all Agent B models):** Every model receives the exact same timestamped PNG sequence sampled at **4 fps** (`21` frames: `t = 0.00, 0.25, ..., 5.00 s`, Nyquist = `2.0 Hz`, safely above `1.2 Hz` oscillation), with exact timestamps listed in the prompt and zero external tools.
- **`B0-native` (raw MP4, where supported):** On models that accept raw MP4 natively, run a separate labeled condition so we can directly test whether native video ingestion helps or silently aliases relative to matched frames.
- **Known-dynamics control (`KD`):** Fresh context on the exact same trial supplying the analytic law and true numeric parameters (without reference source code or particle trajectories), separating code/coordinate errors from visual motion-perception errors.

**Initial Agent B model lineup:** Grok 4.7, OpenAI Astra 6.3, Claude Opus 5.5, and Gemini 4 Neon.

---

## 5. Frozen evaluation protocol

### 5.1 Four mandatory scorer self-tests (must pass before pilot)
1. **Reference pass-through:** Analytic reference through the public interface scores near the numerical floor.
2. **Reseed invariance:** Same dynamics with an independent particle seed maintains near-zero velocity error and defines the normal spatial layout noise floor.
3. **Known perturbations:** +20% speed error, sign reversal, frozen cloud, and oscillation phase shift each move the corresponding metrics by the exact theoretical amounts.
4. **Invalid submissions:** Empty output, duplicate IDs, nonfinite coordinates (`NaN`/`Infinity`), syntax errors, and infinite-loop timeouts are caught cleanly and counted as invalid attempts.

### 5.2 Primary velocity-field metric (correspondence-free)

Each Phase 0 family defines a unique expected velocity at any reconstructed grain position \(p(t)\) and time \(t\), eliminating cross-run grain matching.

For each stable reconstructed particle ID, compute centered finite differences at interior frames (\(\Delta t = 1/60\) s):

```text
v_obs(t) = [p(t + Δt) − p(t − Δt)] / (2Δt)
```

Compute `v_exp(t)` using the **exact same centered finite difference** along the analytic reference trajectory passing through \(p(t)\) at time \(t\) (removing discretization bias — e.g., \(\operatorname{sinc}(\omega \Delta t)\) scaling for rotation). Score valid visible samples with no time shifting or speed rescaling:

```text
relative_velocity_error = sqrt(sum ||v_obs − v_exp||² / sum ||v_exp||²)
rms_velocity_error_px_s = sqrt(mean ||v_obs − v_exp||²)
```

Compute separately for the **observed window (`0–5 s`)** and the **private continuation window (`5–7 s`)**. Flag near-zero expected motion energy instead of dividing by zero.

### 5.3 Spatial coverage, parameter fits, and continuation drift

| Metric | Definition & purpose |
| --- | --- |
| **Spatial layout error (`0–5 s` and `5–7 s`)** | Normalized `32 × 18` occupancy grids per timestamp; `0.5 * sum(|P_ref − P_sub|)` averaged over time. For rigid rotation and translation (where \(v_{\text{exp}}(p)\) is time-independent), the `5–7 s` occupancy error on an asymmetric constellation is what captures accumulated phase/position drift. |
| **Completeness & validity** | Particle count ratio, visible fraction inside `1280 × 720`, ID stability across timestamps, and empty/collapsed cloud flags. |
| **Family-specific parameter fit** | Least-squares fit of signed \(\hat{\omega}\) and center \((\hat{c}_x, \hat{c}_y)\) (for rotation), \(\hat{v}\) (translation), or \((\hat{A}, \hat{f}, \hat{\phi})\) (oscillation) directly from reconstructed trajectories, reporting both parameter error and fit residual. |
| **Synchronized side-by-side replay** | 7-second `60 fps` MP4 showing Original (left) vs. Recreation (right) on the same clock, marking the `5.0 s` private continuation boundary and displaying live error metrics. |

---

## 6. Decision rules & link to later Kinesis stages

| Observation across models | Interpretation & next step |
| --- | --- |
| Blind (`B0-frames`) fails repeatedly while known-dynamics (`KD`) succeeds | Gap is upstream of JS implementation (visual perception / quantitative dynamics inference). Advance to controlled capability steps below. |
| Both `B0` and `KD` fail | Fix interface clarity, coordinate conventions, or sandbox before building motion tools. |
| Parameters estimated accurately in reasoning, but simulation behaves wrongly | Inspect coordinate signs (`+y` downward / CW positive \(\omega\)), units (rad/s vs. deg/s), or `particlesAt` implementation. |
| Both succeed across seeds | Record the result and step up difficulty (combined laws, acceleration, localized reversals). |

Once a recurring blind failure is established, replay the exact same clips in fresh contexts changing one capability at a time: (1) arbitrary timestamped frame access, (2) coding agent writing its own analysis scripts, (3) minimal Kinesis motion measurement (e.g., signed angular velocity / center estimator), and (4) iterative compare-and-refine with matched iteration budgets — then apply the frozen-schedule `R` vs. `R + M_S` vs. `R + M_F` decomposition and 3-ledger logging from [`docs/research-agenda.md`](research-agenda.md).

---

## 7. First deliverable

One complete, reproducible rigid-rotation trial (`trial_0001`):
- Delivered 5 s MP4 (`trial_0001.mp4`) + matched 4 fps `B0-frames` PNGs + SHA-256 hashes + sealed 7 s ground truth
- Verified scorer with all 4 automated self-tests passing (`pytest`)
- Sandboxed Node JS runner
- Multi-model Agent B runs (Grok 4.7, OpenAI Astra 6.3, Claude Opus 5.5, Gemini 4 Neon) in both **Blind (`B0-frames`)** and **Known-Dynamics (`KD`)** conditions
- Machine-readable JSON metrics, synchronized 7 s side-by-side replay MP4s, and a plain-language pilot report answering: **what motion did each model get wrong, and what evidence suggests a tool could help?**
