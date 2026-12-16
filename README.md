# kinesis

> **Work in progress — Phase 0 pilot complete.**

**Kinesis** is a research lab and evolving tool suite for AI video understanding. Its central question is whether a video agent can accurately infer physical motion from video — and distinguish **unsampled evidence**, **inaccurate tool measurements**, and **physically unresolvable ambiguity** — before choosing its next action.

Rather than building a motion-tool library upfront on assumptions, Kinesis is **evidence-gated**: Phase 0 establishes reproducible blind motion failures across models first, and reusable video-inspection tools will live under `kinesis/` only as controlled experiments show they close a real gap.

---

## Current Results: Phase 0 — `trial_0001` (Rigid Rotation)

Six models across two tiers were given the exact same `20` timestamped frames (`4 fps` decoded from a `5.0 s`, `60 fps`, `1280 × 720` clip of 1,000 blue grains rotating rigidly counterclockwise around an off-center pivot `(680.53, 311.57)` at `ω = -1.42947 rad/s`) with **zero tools**, and asked to write a pure standalone JS simulation running through **7.0 s** (including `2.0 s` of private held-out continuation). Every model also ran a **Known-Dynamics (`KD`)** control.

| Tier | Model | Blind Rel Vel Err (0–5 s) | Blind \(\hat{\omega}\) (rad/s) | Blind Center Err (px) | Rigid Fit Resid (px/s) | Blind TV (`0–5 s` / `5–7 s`) | `KD` Rel Vel Err |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| **Strong** | **OpenAI Astra 6.3** | **0.17%** | `-1.4300` | **0.29** | 0.00 | **0.074** / **0.075** | 0.00% |
| **Strong** | **Gemini 4 Neon** | **1.24%** | `-1.4280` | **2.20** | 0.00 | 0.125 / 0.133 | 0.00% |
| **Strong** | **Claude Opus 5.5** | **3.21%** | `-1.4300` | 5.61 | 0.00 | 0.188 / 0.220 | 0.00% |
| **Strong** | **Grok 4.7** | **13.30%** | `-1.4784` | 20.94 | 0.00 | 0.681 / 0.791 | 0.00% |
| **Weaker** | **OpenAI Sol 6.2** | **10.04%** | `-1.4300` | 18.37 | 0.00 | 0.339 / 0.372 | 0.00% |
| **Weaker** | **Claude Sonnet 5.5** | **22.88%** | `-1.3851` | 2.01 | **57.75** | 0.224 / 0.236 | 0.00% |

Full writeup, failure-mode breakdown, and synchronized 7-second side-by-side replays: [`experiments/phase0_recreation/trials/trial_0001/`](experiments/phase0_recreation/trials/trial_0001/README.md).

---

## Repository Structure

```text
kinesis/
├── docs/                                    # Living research specs & protocols
│   ├── research-agenda.md                   # 2024–2026 literature map, 3-way thesis, roadmap
│   └── phase0-baseline-protocol.md          # Phase 0 blind executable-recreation protocol
├── experiments/                             # Self-contained controlled experiments
│   └── phase0_recreation/
│       ├── harness/                         # Deterministic generator, Node sandbox, frozen scorer, replay renderer
│       └── trials/
│           └── trial_0001/                  # Sealed inputs, ground truth, 12 model runs, replays & report
├── tests/                                   # Automated scorer & harness verification
│   └── test_phase0_scorer.py                # All 4 mandatory scorer self-tests
├── pyproject.toml
└── requirements.txt
```

Planned additions as experiments progress:
- `kinesis/` — video-agnostic Python inspection primitives (`ObservationSet`, timestamped/burst samplers, flow/PIV/kymograph detectors, calibrated reliability diagnostics) earned by Phase 0–1 findings.
- `experiments/phase1_*` — sub-period rotation, oscillation & Nyquist aliasing, time-varying / multi-layer dynamics, transient reversals + flash distractors, and perspective depth parallax.

---

## Quickstart

Requires **Python 3.12+**, **Node.js 22+**, and **`ffmpeg`**.

```bash
pip install -r requirements.txt

# 1. Verify the frozen Phase 0 scorer (all 4 mandatory self-tests)
python3 -m pytest -v

# 2. Generate a new deterministic trial
python3 -m experiments.phase0_recreation.harness.generator \
  --trial-id trial_0002 --family rotation --seed 1002

# 3. Re-score all trial_0001 submissions & render synchronized 7s replays
python3 -m experiments.phase0_recreation.harness.run_eval_matrix
```

*(Large regenerable `.npz` trajectory arrays are gitignored; `reference_states.npz` and per-run `trajectory.npz` regenerate deterministically from the generator and `submission.js`.)*
