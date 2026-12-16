"""Frozen independent evaluator for Kinesis Phase 0 baseline experiments."""

from __future__ import annotations

import argparse
import base64
import json
import math
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import numpy as np

GRID_W = 32
GRID_H = 18
MIN_MOTION_ENERGY_RMS = 1e-3  # px/s threshold below which relative error is flagged
RUNNER_PATH = Path(__file__).parent / "runner.mjs"


def run_submission_js(
    code_path: Path,
    seed: int = 42,
    width: int = 1280,
    height: int = 720,
    fps: int = 60,
    total_frames: int = 420,
    timeout_ms: int = 4000,
) -> tuple[dict[str, Any], np.ndarray | None]:
    """Execute a JS simulation in the isolated Node sandbox and unpack (T, N, 2) trajectories."""
    with tempfile.TemporaryDirectory() as tmp:
        out_json = Path(tmp) / "traj.json"
        cmd = [
            "node",
            str(RUNNER_PATH),
            "--code",
            str(code_path),
            "--out",
            str(out_json),
            "--seed",
            str(seed),
            "--width",
            str(width),
            "--height",
            str(height),
            "--fps",
            str(fps),
            "--frames",
            str(total_frames),
            "--timeout",
            str(timeout_ms),
        ]
        try:
            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=max(20.0, (timeout_ms / 1000.0) * 5.0),
            )
        except subprocess.TimeoutExpired:
            return {"valid": False, "error": "process_timeout"}, None

        if proc.returncode != 0 or not out_json.exists():
            return {
                "valid": False,
                "error": f"runner_exit_{proc.returncode}: {proc.stderr.strip()[:300]}",
            }, None

        payload = json.loads(out_json.read_text())

    if not payload.get("valid"):
        return payload, None

    ids = payload["ids"]
    raw_bytes = base64.b64decode(payload["positions_f64_b64"])
    positions = np.frombuffer(raw_bytes, dtype=np.float64).reshape((total_frames, len(ids), 2)).copy()
    meta = {k: v for k, v in payload.items() if k not in ("positions_f64_b64", "ids")}
    meta["num_unique_ids"] = len(ids)
    return meta, positions


def _expected_velocity_centered_fd(
    pos_t: np.ndarray,
    t_sec: float,
    dt: float,
    params: dict[str, Any],
) -> np.ndarray:
    """Centered finite-difference expected velocity through pos_t at t_sec (removes discretization bias)."""
    family = params["family"]
    if family == "translation":
        v = np.array([params["vx"], params["vy"]], dtype=np.float64)
        return np.broadcast_to(v[None, :], pos_t.shape).copy()

    if family == "rotation":
        c = np.array([params["cx"], params["cy"]], dtype=np.float64)
        omega = float(params["omega"])
        q = pos_t - c[None, :]
        # [R(w*dt) - R(-w*dt)] q / (2*dt) = (sin(w*dt) / dt) * (-q_y, q_x)
        scale = math.sin(omega * dt) / dt
        out = np.empty_like(pos_t)
        out[:, 0] = -scale * q[:, 1]
        out[:, 1] = scale * q[:, 0]
        return out

    if family == "oscillation":
        amp = float(params["amplitude"])
        freq = float(params["freq_hz"])
        phi = float(params["phase"])
        vx = (amp * math.sin(2.0 * math.pi * freq * dt) / dt) * math.cos(2.0 * math.pi * freq * t_sec + phi)
        out = np.zeros_like(pos_t)
        out[:, 0] = vx
        return out

    raise ValueError(f"Unsupported family: {family}")


def _velocity_window_metrics(
    sub_pos: np.ndarray,
    timestamps: np.ndarray,
    params: dict[str, Any],
    start_frame: int,
    end_frame: int,
    width: int,
    height: int,
) -> dict[str, Any]:
    """Compute correspondence-free velocity metrics strictly within [start_frame, end_frame)."""
    dt = float(timestamps[1] - timestamps[0])
    sum_sq_err = 0.0
    sum_sq_exp = 0.0
    n_samples = 0

    for k in range(start_frame + 1, end_frame - 1):
        p_prev = sub_pos[k - 1]
        p_curr = sub_pos[k]
        p_next = sub_pos[k + 1]

        finite = (
            np.isfinite(p_prev).all(axis=1)
            & np.isfinite(p_curr).all(axis=1)
            & np.isfinite(p_next).all(axis=1)
        )
        vis = (
            finite
            & (p_curr[:, 0] >= 0.0)
            & (p_curr[:, 0] < width)
            & (p_curr[:, 1] >= 0.0)
            & (p_curr[:, 1] < height)
        )
        if not np.any(vis):
            continue

        v_obs = (p_next[vis] - p_prev[vis]) / (2.0 * dt)
        v_exp = _expected_velocity_centered_fd(p_curr[vis], float(timestamps[k]), dt, params)

        diff = v_obs - v_exp
        sum_sq_err += float(np.sum(diff * diff))
        sum_sq_exp += float(np.sum(v_exp * v_exp))
        n_samples += int(vis.sum())

    if n_samples == 0:
        return {
            "num_samples": 0,
            "rms_velocity_error_px_s": None,
            "rms_expected_speed_px_s": None,
            "relative_velocity_error": None,
            "insufficient_motion_energy": True,
        }

    rms_err = math.sqrt(sum_sq_err / n_samples)
    rms_exp = math.sqrt(sum_sq_exp / n_samples)
    low_energy = rms_exp < MIN_MOTION_ENERGY_RMS
    rel_err = None if low_energy else math.sqrt(sum_sq_err / sum_sq_exp)

    return {
        "num_samples": n_samples,
        "rms_velocity_error_px_s": round(rms_err, 6),
        "rms_expected_speed_px_s": round(rms_exp, 6),
        "relative_velocity_error": None if rel_err is None else round(rel_err, 6),
        "insufficient_motion_energy": low_energy,
    }


def _occupancy_grid(pos: np.ndarray, width: int, height: int) -> tuple[np.ndarray, int]:
    """Compute normalized 32x18 occupancy histogram over visible finite particles."""
    valid = (
        np.isfinite(pos).all(axis=1)
        & (pos[:, 0] >= 0.0)
        & (pos[:, 0] < width)
        & (pos[:, 1] >= 0.0)
        & (pos[:, 1] < height)
    )
    vis = pos[valid]
    n_vis = len(vis)
    if n_vis == 0:
        return np.zeros((GRID_H, GRID_W), dtype=np.float64), 0

    gx = np.clip((vis[:, 0] * (GRID_W / float(width))).astype(np.int32), 0, GRID_W - 1)
    gy = np.clip((vis[:, 1] * (GRID_H / float(height))).astype(np.int32), 0, GRID_H - 1)
    hist = np.zeros((GRID_H, GRID_W), dtype=np.float64)
    np.add.at(hist, (gy, gx), 1.0)
    hist /= float(n_vis)
    return hist, n_vis


def _layout_window_metrics(
    ref_pos: np.ndarray,
    sub_pos: np.ndarray,
    start_frame: int,
    end_frame: int,
    width: int,
    height: int,
) -> tuple[dict[str, Any], list[float]]:
    tvs: list[float] = []
    vis_fracs: list[float] = []
    count_ratios: list[float] = []

    for k in range(start_frame, end_frame):
        p_ref, n_ref = _occupancy_grid(ref_pos[k], width, height)
        p_sub, n_sub = _occupancy_grid(sub_pos[k], width, height)
        n_sub_total = int(np.isfinite(sub_pos[k]).all(axis=1).sum())
        if n_sub == 0:
            tv = 1.0
        else:
            tv = 0.5 * float(np.sum(np.abs(p_ref - p_sub)))
        tvs.append(tv)
        vis_fracs.append(0.0 if n_sub_total == 0 else n_sub / float(n_sub_total))
        count_ratios.append(0.0 if n_ref == 0 else n_sub_total / float(n_ref))

    return (
        {
            "mean_tv_distance": round(float(np.mean(tvs)), 6),
            "start_tv_distance": round(float(tvs[0]), 6),
            "end_tv_distance": round(float(tvs[-1]), 6),
            "max_tv_distance": round(float(np.max(tvs)), 6),
            "mean_visible_fraction": round(float(np.mean(vis_fracs)), 6),
            "mean_particle_count_ratio": round(float(np.mean(count_ratios)), 6),
        },
        tvs,
    )


def _fit_family_parameters(
    sub_pos: np.ndarray,
    timestamps: np.ndarray,
    params: dict[str, Any],
    start_frame: int,
    end_frame: int,
    width: int,
    height: int,
) -> dict[str, Any]:
    """Fit family-specific kinematic parameters directly from reconstructed trajectories."""
    family = params["family"]
    dt = float(timestamps[1] - timestamps[0])

    xs_list, ys_list, vxs_list, vys_list, ts_list = [], [], [], [], []
    for k in range(start_frame + 1, end_frame - 1):
        p_prev = sub_pos[k - 1]
        p_curr = sub_pos[k]
        p_next = sub_pos[k + 1]
        vis = (
            np.isfinite(p_prev).all(axis=1)
            & np.isfinite(p_curr).all(axis=1)
            & np.isfinite(p_next).all(axis=1)
            & (p_curr[:, 0] >= 0.0)
            & (p_curr[:, 0] < width)
            & (p_curr[:, 1] >= 0.0)
            & (p_curr[:, 1] < height)
        )
        if not np.any(vis):
            continue
        v = (p_next[vis] - p_prev[vis]) / (2.0 * dt)
        xs_list.append(p_curr[vis, 0])
        ys_list.append(p_curr[vis, 1])
        vxs_list.append(v[:, 0])
        vys_list.append(v[:, 1])
        ts_list.append(np.full(int(vis.sum()), float(timestamps[k]), dtype=np.float64))

    if not xs_list:
        return {"fit_valid": False}

    xs = np.concatenate(xs_list)
    ys = np.concatenate(ys_list)
    vxs = np.concatenate(vxs_list)
    vys = np.concatenate(vys_list)

    if family == "rotation":
        # Linear system:
        #   vx = -w_fd * y + bx   (bx = w_fd * cy)
        #   vy =  w_fd * x + by   (by = -w_fd * cx)
        n = len(xs)
        a_x = np.column_stack([-ys, np.ones(n), np.zeros(n)])
        a_y = np.column_stack([xs, np.zeros(n), np.ones(n)])
        A = np.vstack([a_x, a_y])
        b = np.concatenate([vxs, vys])
        sol, _, _, _ = np.linalg.lstsq(A, b, rcond=None)
        w_fd, bx, by = float(sol[0]), float(sol[1]), float(sol[2])

        pred = A @ sol
        resid = b - pred
        fit_rms = math.sqrt(float(np.mean(resid[:n] ** 2 + resid[n:] ** 2)))

        # Un-correct finite-difference sinc attenuation when inside principal branch
        if abs(w_fd * dt) < 0.999:
            w_hat = math.asin(w_fd * dt) / dt
        else:
            w_hat = w_fd

        if abs(w_fd) > 1e-3:
            cx_hat = -by / w_fd
            cy_hat = bx / w_fd
            center_err = math.hypot(cx_hat - params["cx"], cy_hat - params["cy"])
        else:
            cx_hat = None
            cy_hat = None
            center_err = None

        true_w = float(params["omega"])
        return {
            "fit_valid": True,
            "omega_true": round(true_w, 5),
            "omega_hat": round(w_hat, 5),
            "omega_abs_error": round(abs(w_hat - true_w), 5),
            "omega_rel_error": round(abs(w_hat - true_w) / abs(true_w), 5),
            "sign_correct": (w_hat * true_w) > 0.0,
            "center_true": [params["cx"], params["cy"]],
            "center_hat": None if cx_hat is None else [round(cx_hat, 2), round(cy_hat, 2)],
            "center_error_px": None if center_err is None else round(center_err, 2),
            "fit_residual_rms_px_s": round(fit_rms, 4),
        }

    if family == "translation":
        vx_hat = float(np.mean(vxs))
        vy_hat = float(np.mean(vys))
        fit_rms = math.sqrt(float(np.mean((vxs - vx_hat) ** 2 + (vys - vy_hat) ** 2)))
        true_vx, true_vy = float(params["vx"]), float(params["vy"])
        vec_err = math.hypot(vx_hat - true_vx, vy_hat - true_vy)
        return {
            "fit_valid": True,
            "v_true": [round(true_vx, 4), round(true_vy, 4)],
            "v_hat": [round(vx_hat, 4), round(vy_hat, 4)],
            "v_error_px_s": round(vec_err, 4),
            "v_rel_error": round(vec_err / math.hypot(true_vx, true_vy), 5),
            "fit_residual_rms_px_s": round(fit_rms, 4),
        }

    if family == "oscillation":
        # Average vx(t) per frame inside the window, fit sinusoid
        frame_ts = []
        frame_vxs = []
        for k in range(start_frame + 1, end_frame - 1):
            p_prev = sub_pos[k - 1]
            p_curr = sub_pos[k]
            p_next = sub_pos[k + 1]
            vis = np.isfinite(p_prev).all(axis=1) & np.isfinite(p_curr).all(axis=1) & np.isfinite(p_next).all(axis=1)
            if np.any(vis):
                frame_ts.append(float(timestamps[k]))
                frame_vxs.append(float(np.mean((p_next[vis, 0] - p_prev[vis, 0]) / (2.0 * dt))))

        t_arr = np.array(frame_ts, dtype=np.float64)
        vx_arr = np.array(frame_vxs, dtype=np.float64)
        # Fine frequency grid scan over [0.05, 3.0] Hz
        freqs = np.linspace(0.05, 3.0, 2951)
        best_sse = float("inf")
        best_f = 0.0
        best_ab = (0.0, 0.0)
        for f in freqs:
            w = 2.0 * math.pi * f
            M = np.column_stack([np.cos(w * t_arr), -np.sin(w * t_arr)])
            ab, _, _, _ = np.linalg.lstsq(M, vx_arr, rcond=None)
            sse = float(np.sum((vx_arr - M @ ab) ** 2))
            if sse < best_sse:
                best_sse = sse
                best_f = float(f)
                best_ab = (float(ab[0]), float(ab[1]))

        a_c, a_s = best_ab
        amp_v = math.hypot(a_c, a_s)
        sinc_factor = math.sin(2.0 * math.pi * best_f * dt) / dt
        amp_hat = amp_v / sinc_factor if abs(sinc_factor) > 1e-6 else 0.0
        phi_hat = math.atan2(a_s, a_c) % (2.0 * math.pi)
        true_phi = float(params["phase"]) % (2.0 * math.pi)
        phi_err = abs((phi_hat - true_phi + math.pi) % (2.0 * math.pi) - math.pi)
        fit_rms = math.sqrt(best_sse / max(1, len(vx_arr)))
        return {
            "fit_valid": True,
            "freq_true_hz": round(float(params["freq_hz"]), 5),
            "freq_hat_hz": round(best_f, 5),
            "freq_abs_error_hz": round(abs(best_f - float(params["freq_hz"])), 5),
            "amplitude_true_px": round(float(params["amplitude"]), 3),
            "amplitude_hat_px": round(amp_hat, 3),
            "amplitude_abs_error_px": round(abs(amp_hat - float(params["amplitude"])), 3),
            "phase_true_rad": round(true_phi, 4),
            "phase_hat_rad": round(phi_hat, 4),
            "phase_abs_error_rad": round(phi_err, 4),
            "fit_residual_rms_px_s": round(fit_rms, 4),
        }

    raise ValueError(f"Unsupported family: {family}")


def score_trajectories(
    sub_pos: np.ndarray,
    ref_pos: np.ndarray,
    timestamps: np.ndarray,
    ground_truth: dict[str, Any],
    runner_meta: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Score a reconstructed (T, N, 2) trajectory against sealed ground truth."""
    width = int(ground_truth["width"])
    height = int(ground_truth["height"])
    delivered_frames = int(ground_truth["delivered_frames"])
    total_frames = int(ground_truth["total_frames"])
    params = ground_truth["params"]

    vel_obs = _velocity_window_metrics(sub_pos, timestamps, params, 0, delivered_frames, width, height)
    vel_cont = _velocity_window_metrics(sub_pos, timestamps, params, delivered_frames, total_frames, width, height)

    layout_obs, tvs_obs = _layout_window_metrics(ref_pos, sub_pos, 0, delivered_frames, width, height)
    layout_cont, tvs_cont = _layout_window_metrics(ref_pos, sub_pos, delivered_frames, total_frames, width, height)

    fit_obs = _fit_family_parameters(sub_pos, timestamps, params, 0, delivered_frames, width, height)
    fit_cont = _fit_family_parameters(sub_pos, timestamps, params, delivered_frames, total_frames, width, height)

    # Check collapsed cloud (std dev < 5 px on both axes at t=0)
    vis0 = np.isfinite(sub_pos[0]).all(axis=1)
    if np.any(vis0):
        spread_x = float(np.std(sub_pos[0, vis0, 0]))
        spread_y = float(np.std(sub_pos[0, vis0, 1]))
        collapsed = (spread_x < 5.0) and (spread_y < 5.0)
    else:
        spread_x = 0.0
        spread_y = 0.0
        collapsed = True

    return {
        "valid": True,
        "trial_id": ground_truth["trial_id"],
        "family": params["family"],
        "runner": runner_meta or {},
        "completeness": {
            "collapsed_cloud": collapsed,
            "t0_std_xy_px": [round(spread_x, 2), round(spread_y, 2)],
            "observed_particle_count_ratio": layout_obs["mean_particle_count_ratio"],
            "observed_visible_fraction": layout_obs["mean_visible_fraction"],
            "continuation_visible_fraction": layout_cont["mean_visible_fraction"],
        },
        "observed_0_5s": {
            "velocity": vel_obs,
            "layout_32x18": layout_obs,
            "parameter_fit": fit_obs,
        },
        "continuation_5_7s": {
            "velocity": vel_cont,
            "layout_32x18": layout_cont,
            "parameter_fit": fit_cont,
        },
        "per_frame_tv": [round(v, 5) for v in (tvs_obs + tvs_cont)],
    }


def evaluate_submission_file(
    code_path: Path,
    trial_dir: Path,
    sim_seed: int = 42,
    save_traj_npz: Path | None = None,
) -> dict[str, Any]:
    """Run a JS submission in the sandbox and score it against trial_dir/private/."""
    gt = json.loads((trial_dir / "private" / "ground_truth.json").read_text())
    ref_npz = np.load(trial_dir / "private" / "reference_states.npz")
    ref_pos = ref_npz["positions"]
    timestamps = ref_npz["timestamps"]

    runner_meta, sub_pos = run_submission_js(
        code_path=code_path,
        seed=sim_seed,
        width=int(gt["width"]),
        height=int(gt["height"]),
        fps=int(gt["fps"]),
        total_frames=int(gt["total_frames"]),
    )

    if not runner_meta.get("valid") or sub_pos is None:
        return {
            "valid": False,
            "trial_id": gt["trial_id"],
            "family": gt["params"]["family"],
            "error": runner_meta.get("error", "unknown_error"),
            "runner": runner_meta,
        }

    if save_traj_npz is not None:
        save_traj_npz.parent.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(save_traj_npz, positions=sub_pos, timestamps=timestamps)

    return score_trajectories(sub_pos, ref_pos, timestamps, gt, runner_meta=runner_meta)


def main() -> None:
    parser = argparse.ArgumentParser(description="Score a JS simulation submission against a trial.")
    parser.add_argument("--trial-dir", type=Path, required=True)
    parser.add_argument("--code", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--save-traj", type=Path, default=None)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    score = evaluate_submission_file(args.code, args.trial_dir, sim_seed=args.seed, save_traj_npz=args.save_traj)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(score, indent=2) + "\n")
    summary = {k: v for k, v in score.items() if k != "per_frame_tv"}
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
