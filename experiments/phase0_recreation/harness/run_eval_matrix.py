"""Evaluate all Agent B submissions for a trial and render synchronized replays."""

from __future__ import annotations

import json
from pathlib import Path

from experiments.phase0_recreation.harness.replay import render_side_by_side_replay
from experiments.phase0_recreation.harness.scorer import evaluate_submission_file

MATRIX = [
    # (run_dir, display_name, tier, condition, render_replay)
    ("openai-astra-6.3_b0_frames", "OpenAI Astra 6.3", "Strong", "B0-frames", True),
    ("gemini-4-neon_b0_frames", "Gemini 4 Neon", "Strong", "B0-frames", True),
    ("claude-opus-5.5_b0_frames", "Claude Opus 5.5", "Strong", "B0-frames", True),
    ("grok-4.7_b0_frames", "Grok 4.7", "Strong", "B0-frames", True),
    ("claude-sonnet-5.5_b0_frames", "Claude Sonnet 5.5", "Weaker", "B0-frames", True),
    ("openai-sol-6.2_b0_frames", "OpenAI Sol 6.2", "Weaker", "B0-frames", True),
    ("openai-astra-6.3_kd", "OpenAI Astra 6.3", "Strong", "KD", False),
    ("gemini-4-neon_kd", "Gemini 4 Neon", "Strong", "KD", False),
    ("claude-opus-5.5_kd", "Claude Opus 5.5", "Strong", "KD", False),
    ("grok-4.7_kd", "Grok 4.7", "Strong", "KD", False),
    ("claude-sonnet-5.5_kd", "Claude Sonnet 5.5", "Weaker", "KD", False),
    ("openai-sol-6.2_kd", "OpenAI Sol 6.2", "Weaker", "KD", False),
]


def main() -> None:
    trial_dir = Path("experiments/phase0_recreation/trials/trial_0001")
    runs_dir = trial_dir / "runs"
    summary_rows = []

    for run_name, model_name, tier, condition, do_replay in MATRIX:
        rdir = runs_dir / run_name
        code_path = rdir / "submission.js"
        traj_path = rdir / "trajectory.npz"
        score_path = rdir / "score.json"

        score = evaluate_submission_file(code_path, trial_dir, sim_seed=42, save_traj_npz=traj_path)
        score["model"] = model_name
        score["tier"] = tier
        score["condition"] = condition
        score_path.write_text(json.dumps(score, indent=2) + "\n")

        if do_replay and score.get("valid") and traj_path.exists():
            replay_mp4 = rdir / f"replay_{run_name}.mp4"
            render_side_by_side_replay(
                trial_dir,
                traj_path,
                score,
                replay_mp4,
                label=f"{model_name} ({condition})",
            )

        if score.get("valid"):
            obs = score["observed_0_5s"]
            cont = score["continuation_5_7s"]
            fit = obs["parameter_fit"]
            summary_rows.append(
                {
                    "tier": tier,
                    "model": model_name,
                    "condition": condition,
                    "valid": True,
                    "pure": score["runner"].get("is_pure"),
                    "id_stable": score["runner"].get("id_stable"),
                    "n_particles": score["runner"].get("num_unique_ids"),
                    "rel_vel_0_5s": obs["velocity"]["relative_velocity_error"],
                    "rel_vel_5_7s": cont["velocity"]["relative_velocity_error"],
                    "rms_vel_0_5s": obs["velocity"]["rms_velocity_error_px_s"],
                    "tv_t0": obs["layout_32x18"]["start_tv_distance"],
                    "tv_0_5s": obs["layout_32x18"]["mean_tv_distance"],
                    "tv_5_7s": cont["layout_32x18"]["mean_tv_distance"],
                    "omega_hat": fit.get("omega_hat"),
                    "omega_rel_err": fit.get("omega_rel_error"),
                    "sign_ok": fit.get("sign_correct"),
                    "center_hat": fit.get("center_hat"),
                    "center_err_px": fit.get("center_error_px"),
                    "fit_resid_px_s": fit.get("fit_residual_rms_px_s"),
                }
            )
        else:
            summary_rows.append(
                {
                    "tier": tier,
                    "model": model_name,
                    "condition": condition,
                    "valid": False,
                    "error": score.get("error"),
                }
            )

    out_summary = trial_dir / "summary_metrics.json"
    out_summary.write_text(json.dumps(summary_rows, indent=2) + "\n")
    print(json.dumps(summary_rows, indent=2))


if __name__ == "__main__":
    main()
