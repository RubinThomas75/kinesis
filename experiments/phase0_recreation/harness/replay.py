"""Synchronized 7-second side-by-side replay renderer (Original vs. Agent B recreation)."""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from experiments.phase0_recreation.harness.generator import DELIVERED_FRAMES, FPS, HEIGHT, WIDTH, render_frame

PANEL_W = 640
PANEL_H = 360
TOP_BAR = 44
BOT_BAR = 44
OUT_W = PANEL_W * 2 + 4  # 4 px center divider
OUT_H = TOP_BAR + PANEL_H + BOT_BAR  # 448 (divisible by 2 for yuv420p)


def _load_font(size: int) -> ImageFont.ImageFont:
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size=size)
    return ImageFont.load_default()


def render_side_by_side_replay(
    trial_dir: Path,
    sub_traj_npz: Path,
    score_json: dict[str, Any],
    out_mp4: Path,
    label: str,
) -> None:
    """Render synchronized 7s 60fps MP4 with a 5.0s private continuation boundary."""
    ref_npz = np.load(trial_dir / "private" / "reference_states.npz")
    ref_pos = ref_npz["positions"]
    timestamps = ref_npz["timestamps"]
    sub_pos = np.load(sub_traj_npz)["positions"]

    font_md = _load_font(15)
    font_sm = _load_font(13)

    per_frame_tv = score_json.get("per_frame_tv", [])
    obs_vel = score_json.get("observed_0_5s", {}).get("velocity", {}).get("relative_velocity_error")
    cont_vel = score_json.get("continuation_5_7s", {}).get("velocity", {}).get("relative_velocity_error")
    obs_fit = score_json.get("observed_0_5s", {}).get("parameter_fit", {})
    w_true = obs_fit.get("omega_true")
    w_hat = obs_fit.get("omega_hat")

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{OUT_W}x{OUT_H}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        "-preset",
        "medium",
        "-movflags",
        "+faststart",
        str(out_mp4),
    ]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    total_frames = ref_pos.shape[0]

    try:
        for i in range(total_frames):
            t_sec = float(timestamps[i])
            is_cont = i >= DELIVERED_FRAMES

            left_full = render_frame(ref_pos[i], WIDTH, HEIGHT)
            right_full = render_frame(sub_pos[i], WIDTH, HEIGHT)

            left_img = Image.fromarray(left_full).resize((PANEL_W, PANEL_H), Image.Resampling.BILINEAR)
            right_img = Image.fromarray(right_full).resize((PANEL_W, PANEL_H), Image.Resampling.BILINEAR)

            canvas = Image.new("RGB", (OUT_W, OUT_H), (16, 18, 24))
            canvas.paste(left_img, (0, TOP_BAR))
            canvas.paste(right_img, (PANEL_W + 4, TOP_BAR))

            draw = ImageDraw.Draw(canvas)
            # Center divider
            div_color = (220, 120, 40) if is_cont else (55, 65, 82)
            draw.rectangle([PANEL_W, TOP_BAR, PANEL_W + 3, TOP_BAR + PANEL_H], fill=div_color)

            # Top header
            draw.text((12, 14), "ORIGINAL (Ground Truth)", fill=(215, 225, 240), font=font_sm)
            draw.text((PANEL_W + 16, 14), f"RECREATION: {label}", fill=(215, 225, 240), font=font_sm)

            badge_text = "HELD-OUT (5-7s)" if is_cont else "OBSERVED (0-5s)"
            badge_bg = (180, 68, 28) if is_cont else (36, 92, 148)
            bx0 = OUT_W - 160
            draw.rectangle([bx0, 8, OUT_W - 10, 34], fill=badge_bg)
            draw.text((bx0 + 12, 13), badge_text, fill=(255, 255, 255), font=font_sm)

            # Continuation frame highlight border on panels
            if is_cont:
                draw.rectangle([0, TOP_BAR, OUT_W - 1, TOP_BAR + PANEL_H - 1], outline=(220, 120, 40), width=2)

            # Bottom progress bar + metrics
            bar_x0, bar_x1 = 14, 340
            bar_y0, bar_y1 = TOP_BAR + PANEL_H + 16, TOP_BAR + PANEL_H + 26
            draw.rectangle([bar_x0, bar_y0, bar_x1, bar_y1], fill=(42, 48, 60))
            prog_x = bar_x0 + int((bar_x1 - bar_x0) * (i / float(max(1, total_frames - 1))))
            draw.rectangle([bar_x0, bar_y0, prog_x, bar_y1], fill=(220, 120, 40) if is_cont else (72, 168, 255))
            # 5.0s tick mark
            split_x = bar_x0 + int((bar_x1 - bar_x0) * (DELIVERED_FRAMES / float(total_frames)))
            draw.rectangle([split_x - 1, bar_y0 - 4, split_x + 1, bar_y1 + 4], fill=(255, 196, 64))

            tv_now = per_frame_tv[i] if i < len(per_frame_tv) else float("nan")
            vel_obs_s = "n/a" if obs_vel is None else f"{obs_vel * 100:.1f}%"
            vel_cont_s = "n/a" if cont_vel is None else f"{cont_vel * 100:.1f}%"
            w_str = ""
            if w_true is not None and w_hat is not None:
                w_str = f"  |  w_true={w_true:+.3f}, w_hat={w_hat:+.3f} rad/s"

            metrics_text = (
                f"t = {t_sec:0.2f}s / 7.00s  |  TV(t) = {tv_now:0.3f}  |  "
                f"rel_vel(0-5s)={vel_obs_s}, (5-7s)={vel_cont_s}{w_str}"
            )
            draw.text((358, TOP_BAR + PANEL_H + 14), metrics_text, fill=(210, 220, 232), font=font_sm)

            proc.stdin.write(np.asarray(canvas, dtype=np.uint8).tobytes())
    finally:
        proc.stdin.close()

    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg replay failed with exit code {rc}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Render a synchronized 7s side-by-side replay MP4.")
    parser.add_argument("--trial-dir", type=Path, required=True)
    parser.add_argument("--traj", type=Path, required=True)
    parser.add_argument("--score", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--label", required=True)
    args = parser.parse_args()

    score = json.loads(args.score.read_text())
    render_side_by_side_replay(args.trial_dir, args.traj, score, args.out, args.label)


if __name__ == "__main__":
    main()
