# Kinesis Phase 0 — `trial_0001` Multi-Model Baseline Report

*Date: December 15, 2026 · Family: Rigid Rotation · Seed: `1001`*

## 1. Trial Summary & Ground Truth

- **Delivered clip:** `trials/trial_0001/delivered/trial_0001.mp4` (`1280 × 720`, `60 fps`, `5.0 s` / `300` frames, SHA-256 `bba09cf47a02a8497a976d422cf084cf784667dbfa4cdf62b6b24259c7721f11`)
- **Matched input (`B0-frames`):** `20` PNG frames decoded directly from the delivered MP4 at `4 fps` (`t = 0.00, 0.25, ..., 4.75 s`). Zero tools allowed.
- **Private continuation window:** `5.0–7.0 s` (`120` held-out frames).
- **Ground-truth law:** Rigid 2D rotation \(p(t) = c + R(\omega t)(p_0 - c)\) in screen coordinates (`+x` right, `+y` down; positive \(\omega\) is clockwise).
  - Pivot center: \(c = (680.534,\ 311.570)\) px (deliberately off-center from canvas midpoint `(640, 360)`).
  - Angular velocity: \(\omega = -1.42947\ \text{rad/s}\) (counterclockwise, period \(T = 4.3955\ \text{s}\), ~1.14 full revolutions inside the 5 s observed window).
  - Constellation: `1,000` blue grains in 5 asymmetric Gaussian clusters (`320, 240, 180, 150, 110`), zero boundary clipping over 7 s.
- **Scorer verification:** All 4 mandatory scorer self-tests (`tests/test_scorer.py`, 8 test cases) passed before evaluation.
- **Same-constellation reseed noise floor (5 independent seeds, exact parameters):** `TV(t=0) = 0.085`, `TV(0–5 s) = 0.092`.

---

## 2. Quantitative Results (Two Model Tiers × Two Conditions)

### Blind Reconstruction (`B0-frames`, 20 frames at 4 fps, zero tools)

| Tier | Model | Valid / Pure | Rel Vel Err (0–5 s) | Rel Vel Err (5–7 s) | RMS Vel Err (px/s) | \(\hat{\omega}\) (rad/s) | \(|\Delta\omega|/|\omega|\) | Center Err (px) | Rigid Fit Resid (px/s) | TV `t=0` | TV `0–5 s` | TV `5–7 s` |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Strong** | **OpenAI Astra 6.3** | Yes / Yes | **0.17%** | **0.16%** | 0.42 | `-1.4300` | 0.04% | **0.29** | 0.00 | **0.073** | **0.074** | **0.075** |
| **Strong** | **Gemini 4 Neon** | Yes / Yes | **1.24%** | **1.22%** | 3.15 | `-1.4280` | 0.10% | **2.20** | 0.00 | 0.131 | 0.125 | 0.133 |
| **Strong** | **Claude Opus 5.5** | Yes / Yes | **3.21%** | **3.24%** | 8.02 | `-1.4300` | 0.04% | 5.61 | 0.00 | 0.149 | 0.188 | 0.220 |
| **Strong** | **Grok 4.7** | Yes / Yes | **13.30%** | **13.31%** | 30.95 | `-1.4784` | 3.42% | 20.94 | 0.00 | 0.730 | 0.681 | 0.791 |
| **Weaker** | **OpenAI Sol 6.2** | Yes / Yes | **10.04%** | **9.74%** | 26.25 | `-1.4300` | 0.04% | 18.37 | 0.00 | 0.319 | 0.339 | 0.372 |
| **Weaker** | **Claude Sonnet 5.5** | Yes / Yes | **22.88%** | **22.92%** | 58.35 | `-1.3851` | 3.10% | 2.01 | **57.75** | 0.172 | 0.224 | 0.236 |

### Known-Dynamics Control (`KD`, exact equation & parameters supplied + `t = 0` frame)

| Tier | Model | Valid / Pure | Rel Vel Err (0–5 s) | Rel Vel Err (5–7 s) | Center Err (px) | TV `t=0` | TV `0–5 s` | TV `5–7 s` |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Strong** | **OpenAI Astra 6.3** | Yes / Yes | 0.00% | 0.00% | 0.00 | **0.059** | **0.056** | **0.055** |
| **Strong** | **OpenAI Sol 6.2** *(Weaker)* | Yes / Yes | 0.00% | 0.00% | 0.00 | 0.121 | 0.109 | 0.110 |
| **Strong** | **Claude Opus 5.5** | Yes / Yes | 0.00% | 0.00% | 0.00 | 0.147 | 0.130 | 0.130 |
| **Strong** | **Gemini 4 Neon** | Yes / Yes | 0.00% | 0.00% | 0.00 | 0.143 | 0.135 | 0.134 |
| **Weaker** | **Claude Sonnet 5.5** | Yes / Yes | 0.00% | 0.00% | 0.00 | 0.176 | 0.167 | 0.167 |
| **Strong** | **Grok 4.7** | Yes / Yes | 0.00% | 0.00% | 0.00 | **0.680** | **0.686** | **0.683** |

*(All 6 synchronized 7-second side-by-side replays are saved under `trials/trial_0001/runs/<run>/replay_<run>.mp4`.)*

---

## 3. Investigation: What Each Model Got Right and Wrong

### 3.1 The `KD` control rules out interface, sign, and coding bugs
All **6/6 models** scored `0.00%` velocity error, `0.00 px` center error, `pure = true`, and `id_stable = true` in `KD`. None flipped the screen-space `+y`-downward rotation sign or wrote buggy JS. Every dynamics error in `B0-frames` is genuinely upstream of implementation.

### 3.2 Strong tier (Astra 6.3, Gemini 4 Neon, Claude Opus 5.5) nearly solved clean 4-fps rigid rotation blind
- **OpenAI Astra 6.3 (`0.17%` rel vel err, `0.29 px` pivot err, `0.074` TV):** Remarkably, Astra 6.3 beat the random Gaussian reseed floor (`0.092` TV) by fitting multi-component sub-Gaussians plus explicit outer-silhouette satellite grains directly from the `1024 × 576` attached frames and rescaling by `1.25×`.
- **Gemini 4 Neon (`1.24%` rel vel err, `2.20 px` pivot err, `0.125` TV):** Clean 5-cluster anisotropic Gaussian fit directly in `1280 × 720`, accurate to ~0.1% in \(\omega\) and ~2 px on the pivot.
- **Claude Opus 5.5 (`3.21%` rel vel err, `5.61 px` pivot err, `0.188 -> 0.220` TV):** Nailed \(\omega = -1.430\ \text{rad/s}\) (`0.04%` error); nearly all of its `3.2%` velocity error (`8.0 px/s`) came from the `5.6 px` horizontal pivot offset (`1.43 × 5.6 ≈ 8.0 px/s`).

**Why this trial was solvable for top Strong models:** With \(\omega = -1.429\ \text{rad/s}\) (\(T = 4.40\ \text{s}\)), the constellation completed **1.14 full revolutions** inside the 5-second clip. Models could match `t = 0.00 s` directly against `t = 4.25–4.50 s` to read off the period to `< 0.1%` without measuring instantaneous local velocities.

### 3.3 Four distinct failure modes exposed across the full 6-model lineup

1. **Keyframe memorization instead of physical-law recovery (`Claude Sonnet 5.5`, Weaker tier — `22.88%` vel err, `57.75 px/s` fit residual):**
   - Sonnet 5.5 saw the `4.4 s` repetition period but **failed to commit to a rigid-body rotation law**. Instead, it hand-read 18 keyframe centers per cluster and replayed them via periodic Hermite splines — leaving 4 clusters non-rotating internally (`w = 0`) and rotating the elongated cluster B at half the true rate (`-π / T` instead of `-2π / T`).
   - *Scorer insight:* Spatial TV (`0.224`) looked deceptively decent compared to Sol 6.2 (`0.339`) and Grok 4.7 (`0.681`), because periodic centroid replay tracks cluster centers fairly well. The **velocity-field metric (`22.9%`) + rigid-fit residual (`57.75 px/s` vs. `0.00` for every other model)** caught the non-rigid physics immediately.

2. **Global coordinate / scale drift while nailing angular rate (`OpenAI Sol 6.2`, Weaker tier — `10.04%` vel err, `0.04%` \(\omega\) err, `18.37 px` pivot err):**
   - Sol 6.2 matched Astra 6.3 and Opus 5.5 on angular velocity (`-1.430 rad/s`), but shifted the entire constellation and pivot `(697.1, 319.5)` by `~18 px` (`1.43 × 18.4 ≈ 26.3 px/s`, explaining ~100% of its `26.25 px/s` RMS velocity error).
   - Comparing `KD` (`TV = 0.121`, where Sol 6.2 explicitly measured in `1024 × 576` and multiplied by `1.25`) against `B0-frames` (`TV = 0.319`, where it estimated `1280 × 720` directly) pinpoints **multi-frame spatial coordinate grounding** as its main gap.

3. **Wrong physical prior + static spatial grounding weakness (`Grok 4.7`, Strong tier — `13.30%` vel err, `20.94 px` pivot err, `0.730` TV):**
   - Grok 4.7 explicitly assumed rotation occurred around the constellation centroid `(701, 316)` (`20.9 px` from the true pivot) and rounded the period to `4.25 s` (`+3.42%` speed error, driving `5–7 s` continuation TV up to `0.791`).
   - Crucially, `KD` revealed that Grok 4.7's spatial layout error stayed **`0.680`** even on a single frame with exact dynamics (placing clusters 50–110 px off), proving a **static pixel-localization gap** distinct from temporal motion estimation.

4. **Platform attachment downscaling (`1280 × 720 -> 1024 × 576`) matters for pixel-coordinate tasks:**
   - Models that detected the attached image resolution (`1024 × 576`) and scaled coordinates by `1.25×` (Astra 6.3, Opus 5.5, Sonnet 5.5, Sol 6.2 in `KD`) achieved dramatically tighter `t = 0` grounding (`TV 0.06–0.18`) than those that guessed `1280 × 720` coordinates directly.

---

## 4. Implications Before Scaling to 30 Clips

**Plain-language answer to §8:**
> On a clean, unoccluded 5-second rigid rotation completing >1 full revolution at 4 fps, top Strong-tier models (Astra 6.3, Gemini 4 Neon, Claude Opus 5.5) already recover angular speed to `0.04–0.10%` and pivot location to `0.3–5.6 px` blind. The reproducible blind failures on this trial are (a) **non-physical keyframe memorization** in Claude Sonnet 5.5 (`22.9%` vel err), (b) **spatial coordinate & pivot drift** in OpenAI Sol 6.2 (`10.0%`) and Grok 4.7 (`13.3%`), and (c) **centroid-pivot assumption + period rounding** in Grok 4.7.

**What this suggests before running 30 easy single-law clips:**
1. **Tighten the prompt slightly against keyframe tables** if we want purely analytic/procedural models (or keep it open and test *non-periodic* motion where periodic keyframe replay collapses during seconds 5–7!).
2. **Test where Strong-tier models actually break** before building custom motion tools:
   - **Sub-period rotation / shorter observation (`< 0.6` revolutions in the clip):** removes the `frame 0 ≈ frame 18` period-matching shortcut.
   - **Oscillation (`0.4–1.2 Hz`) & non-integer cycles:** tests exact frequency/phase recovery and 5–7 s phase extrapolation (plus 1 fps vs. 4 fps Nyquist aliasing).
   - **Time-varying or multi-component dynamics:** angular acceleration / damping (\(\omega(t) = \omega_0 + \alpha t\)), differential rotation (\(\omega(r)\)), combined translation + rotation, or **two crossing/counter-rotating layers** — where a single-law eyeball guess fails even for Astra 6.3, Neon, and Opus.
   - **Brief localized transient events** (connecting directly to `docs/research-agenda.md` Exp 1): a `150 ms` reversal inside a `5 s` clip is literally invisible to uniform `4 fps` frames (`250 ms` spacing), forcing genuine adaptive/tool-assisted video inspection.
