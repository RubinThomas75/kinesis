"""All four mandatory scorer self-tests for Kinesis Phase 0 baseline evaluation."""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
import pytest

from experiments.phase0_recreation.harness.generator import (
    generate_trial,
    sample_asymmetric_constellation,
    simulate_analytic,
)
from experiments.phase0_recreation.harness.scorer import evaluate_submission_file, score_trajectories


def _write_js_for_positions(path: Path, p0: np.ndarray, params: dict, modifier: str = "exact") -> None:
    """Emit a standalone JS Simulation from explicit p0 + analytic law (with optional perturbation)."""
    pts_json = json.dumps([[round(float(x), 6), round(float(y), 6)] for x, y in p0])
    family = params["family"]

    if family == "rotation":
        cx = params["cx"]
        cy = params["cy"]
        omega = params["omega"]
        if modifier == "speed_plus_20":
            omega = omega * 1.2
        elif modifier == "reversed":
            omega = -omega
        elif modifier == "frozen":
            omega = 0.0
        body = f"""
        const cx = {cx}, cy = {cy}, omega = {omega};
        const ang = omega * tSeconds;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        return this.p0.map((pt, idx) => {{
          const qx = pt[0] - cx, qy = pt[1] - cy;
          return {{ id: idx, x: cx + ca * qx - sa * qy, y: cy + sa * qx + ca * qy }};
        }});
        """
    elif family == "oscillation":
        amp = params["amplitude"]
        freq = params["freq_hz"]
        phi = params["phase"]
        if modifier == "phase_shift_pi_2":
            phi = phi + math.pi / 2.0
        elif modifier == "frozen":
            amp = 0.0
        body = f"""
        const amp = {amp}, freq = {freq}, phi = {phi};
        const x0Shift = amp * Math.sin(phi);
        const dx = amp * Math.sin(2 * Math.PI * freq * tSeconds + phi) - x0Shift;
        return this.p0.map((pt, idx) => ({{ id: idx, x: pt[0] + dx, y: pt[1] }}));
        """
    else:
        raise ValueError(family)

    js = f"""
function createSimulation() {{
  return {{
    p0: {pts_json},
    initialize(seed, width, height) {{}},
    particlesAt(tSeconds) {{
      {body}
    }},
  }};
}}
"""
    path.write_text(js)


@pytest.fixture(scope="module")
def rotation_trial(tmp_path_factory: pytest.TempPathFactory) -> Path:
    root = tmp_path_factory.mktemp("trials_rot")
    generate_trial("test_rot", "rotation", seed=777, trials_root=root)
    return root / "test_rot"


@pytest.fixture(scope="module")
def oscillation_trial(tmp_path_factory: pytest.TempPathFactory) -> Path:
    root = tmp_path_factory.mktemp("trials_osc")
    generate_trial("test_osc", "oscillation", seed=888, trials_root=root)
    return root / "test_osc"


def test_1_reference_passthrough_near_numerical_floor(rotation_trial: Path, tmp_path: Path) -> None:
    gt = json.loads((rotation_trial / "private" / "ground_truth.json").read_text())
    ref_npz = np.load(rotation_trial / "private" / "reference_states.npz")
    p0 = ref_npz["positions"][0]

    code = tmp_path / "ref_exact.js"
    _write_js_for_positions(code, p0, gt["params"], modifier="exact")
    score = evaluate_submission_file(code, rotation_trial)

    assert score["valid"] is True
    assert score["runner"]["is_pure"] is True
    assert score["runner"]["id_stable"] is True
    assert score["observed_0_5s"]["velocity"]["relative_velocity_error"] < 1e-4
    assert score["continuation_5_7s"]["velocity"]["relative_velocity_error"] < 1e-4
    assert score["observed_0_5s"]["layout_32x18"]["mean_tv_distance"] < 1e-4
    assert score["continuation_5_7s"]["layout_32x18"]["mean_tv_distance"] < 1e-4
    assert score["observed_0_5s"]["parameter_fit"]["omega_abs_error"] < 1e-4
    assert score["observed_0_5s"]["parameter_fit"]["center_error_px"] < 0.05


def test_2_reseed_invariance_scores_low_velocity_error(rotation_trial: Path) -> None:
    gt = json.loads((rotation_trial / "private" / "ground_truth.json").read_text())
    ref_npz = np.load(rotation_trial / "private" / "reference_states.npz")
    ref_pos = ref_npz["positions"]
    timestamps = ref_npz["timestamps"]
    params = gt["params"]

    # Independent random constellation seed with identical dynamics
    rng = np.random.default_rng(999_999)
    p0_alt, _ = sample_asymmetric_constellation(
        rng,
        anchor_x=params["anchor_x"],
        anchor_y=params["anchor_y"],
        max_radius=params["max_radius"],
    )
    sub_pos = simulate_analytic(p0_alt, params, timestamps)
    score = score_trajectories(sub_pos, ref_pos, timestamps, gt)

    assert score["valid"] is True
    # Dynamics error must be at numerical floor regardless of particle seed
    assert score["observed_0_5s"]["velocity"]["relative_velocity_error"] < 1e-10
    assert score["continuation_5_7s"]["velocity"]["relative_velocity_error"] < 1e-10
    assert score["observed_0_5s"]["parameter_fit"]["omega_abs_error"] < 1e-4
    assert score["observed_0_5s"]["parameter_fit"]["center_error_px"] < 0.01


def test_3_known_perturbations_match_theory(
    rotation_trial: Path,
    oscillation_trial: Path,
    tmp_path: Path,
) -> None:
    # Rotation perturbations: +20% speed, reversed direction, frozen
    gt = json.loads((rotation_trial / "private" / "ground_truth.json").read_text())
    p0 = np.load(rotation_trial / "private" / "reference_states.npz")["positions"][0]

    code_20 = tmp_path / "rot_plus20.js"
    _write_js_for_positions(code_20, p0, gt["params"], modifier="speed_plus_20")
    s_20 = evaluate_submission_file(code_20, rotation_trial)
    assert abs(s_20["observed_0_5s"]["velocity"]["relative_velocity_error"] - 0.20) < 0.01
    assert abs(s_20["observed_0_5s"]["parameter_fit"]["omega_rel_error"] - 0.20) < 0.01
    # Continuation layout TV must exceed t=0 TV because angular phase drifted
    assert s_20["continuation_5_7s"]["layout_32x18"]["mean_tv_distance"] > 0.25

    code_rev = tmp_path / "rot_rev.js"
    _write_js_for_positions(code_rev, p0, gt["params"], modifier="reversed")
    s_rev = evaluate_submission_file(code_rev, rotation_trial)
    assert abs(s_rev["observed_0_5s"]["velocity"]["relative_velocity_error"] - 2.00) < 0.02
    assert s_rev["observed_0_5s"]["parameter_fit"]["sign_correct"] is False

    code_frz = tmp_path / "rot_frozen.js"
    _write_js_for_positions(code_frz, p0, gt["params"], modifier="frozen")
    s_frz = evaluate_submission_file(code_frz, rotation_trial)
    assert abs(s_frz["observed_0_5s"]["velocity"]["relative_velocity_error"] - 1.00) < 0.01

    # Oscillation perturbation: pi/2 phase shift -> sqrt(2) relative velocity error
    gt_o = json.loads((oscillation_trial / "private" / "ground_truth.json").read_text())
    p0_o = np.load(oscillation_trial / "private" / "reference_states.npz")["positions"][0]
    code_phase = tmp_path / "osc_phase.js"
    _write_js_for_positions(code_phase, p0_o, gt_o["params"], modifier="phase_shift_pi_2")
    s_phase = evaluate_submission_file(code_phase, oscillation_trial)
    assert abs(s_phase["observed_0_5s"]["velocity"]["relative_velocity_error"] - math.sqrt(2.0)) < 0.08
    assert abs(s_phase["observed_0_5s"]["parameter_fit"]["phase_abs_error_rad"] - math.pi / 2.0) < 0.08


@pytest.mark.parametrize(
    "name,code_str,expected_substr",
    [
        (
            "empty_output",
            "function createSimulation(){ return { initialize(){}, particlesAt(){ return []; } }; }",
            "empty_output",
        ),
        (
            "duplicate_ids",
            "function createSimulation(){ return { initialize(){}, particlesAt(){ return [{id:1,x:10,y:10},{id:1,x:20,y:20}]; } }; }",
            "duplicate_id",
        ),
        (
            "nonfinite_coords",
            "function createSimulation(){ return { initialize(){}, particlesAt(){ return [{id:1,x:NaN,y:10}]; } }; }",
            "nonfinite",
        ),
        (
            "syntax_error",
            "function createSimulation( { broken",
            "load_error",
        ),
        (
            "infinite_loop_timeout",
            "function createSimulation(){ return { initialize(){ while(true){} }, particlesAt(){ return []; } }; }",
            "timed out",
        ),
    ],
)
def test_4_invalid_submissions_rejected_cleanly(
    rotation_trial: Path,
    tmp_path: Path,
    name: str,
    code_str: str,
    expected_substr: str,
) -> None:
    code = tmp_path / f"{name}.js"
    code.write_text(code_str)
    score = evaluate_submission_file(code, rotation_trial)
    assert score["valid"] is False
    assert expected_substr in score["error"].lower()
