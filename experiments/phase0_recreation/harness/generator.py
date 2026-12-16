"""Deterministic 2D particle-cloud generator for Kinesis Phase 0 baseline trials."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path
from typing import Any

import numpy as np

WIDTH = 1280
HEIGHT = 720
FPS = 60
DELIVERED_SECONDS = 5.0
TOTAL_SECONDS = 7.0
DELIVERED_FRAMES = int(round(DELIVERED_SECONDS * FPS))  # 300
TOTAL_FRAMES = int(round(TOTAL_SECONDS * FPS))          # 420
NUM_PARTICLES = 1000
GRAIN_RADIUS_PX = 2.6
GRAIN_COLOR_RGB = np.array([72.0, 168.0, 255.0], dtype=np.float32)  # bright crisp blue


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _make_grain_stamp(radius: float = GRAIN_RADIUS_PX) -> tuple[np.ndarray, int]:
    """Precompute an anti-aliased circular grain alpha stamp."""
    half = int(math.ceil(radius + 1.0))
    coords = np.arange(-half, half + 1, dtype=np.float32)
    yy, xx = np.meshgrid(coords, coords, indexing="ij")
    dist = np.sqrt(xx * xx + yy * yy)
    alpha = np.clip((radius + 0.5 - dist), 0.0, 1.0)
    # Softly sharpen interior while preserving smooth subpixel edge
    alpha = np.power(alpha, 0.75)
    return alpha, half


_STAMP_ALPHA, _STAMP_HALF = _make_grain_stamp()


def render_frame(
    positions: np.ndarray,
    width: int = WIDTH,
    height: int = HEIGHT,
    color_rgb: np.ndarray = GRAIN_COLOR_RGB,
) -> np.ndarray:
    """Render equal-sized anti-aliased blue grains onto a pure black RGB canvas."""
    canvas = np.zeros((height, width), dtype=np.float32)
    if positions.size == 0:
        return np.zeros((height, width, 3), dtype=np.uint8)

    xs = np.rint(positions[:, 0]).astype(np.int32)
    ys = np.rint(positions[:, 1]).astype(np.int32)
    h = _STAMP_HALF
    stamp = _STAMP_ALPHA

    valid = (xs >= -h) & (xs < width + h) & (ys >= -h) & (ys < height + h)
    xs = xs[valid]
    ys = ys[valid]

    for x, y in zip(xs, ys):
        x0 = max(0, x - h)
        x1 = min(width, x + h + 1)
        y0 = max(0, y - h)
        y1 = min(height, y + h + 1)
        sx0 = x0 - (x - h)
        sx1 = sx0 + (x1 - x0)
        sy0 = y0 - (y - h)
        sy1 = sy0 + (y1 - y0)
        patch = canvas[y0:y1, x0:x1]
        np.maximum(patch, stamp[sy0:sy1, sx0:sx1], out=patch)

    rgb = np.clip(canvas[:, :, None] * color_rgb[None, None, :], 0.0, 255.0).astype(np.uint8)
    return rgb


def sample_asymmetric_constellation(
    rng: np.random.Generator,
    anchor_x: float,
    anchor_y: float,
    max_radius: float,
    n_particles: int = NUM_PARTICLES,
) -> tuple[np.ndarray, list[dict[str, Any]]]:
    """Generate a strongly asymmetric multi-cluster constellation within max_radius."""
    base_angle = float(rng.uniform(0.0, 2.0 * math.pi))

    # 5 visibly distinct clusters at asymmetric angles, radii, and elongations
    specs = [
        # (fraction, radial_frac, angle_offset_rad, sigma_radial_frac, sigma_tang_frac)
        (0.32, 0.52, 0.00, 0.085, 0.060),   # Large primary lobe
        (0.24, 0.78, 0.42, 0.045, 0.110),   # Outer elongated crescent arm
        (0.18, 0.66, 2.05, 0.070, 0.055),   # Distinct far satellite (~117 deg)
        (0.15, 0.28, -1.35, 0.055, 0.050),  # Compact inner-offset knot
        (0.11, 0.84, -2.25, 0.045, 0.045),  # Small outer beacon tip
    ]

    counts = [int(round(f * n_particles)) for f, *_ in specs]
    counts[0] += n_particles - sum(counts)

    pts_list: list[np.ndarray] = []
    cluster_meta: list[dict[str, Any]] = []

    for count, (_, r_frac, ang_off, sr_frac, st_frac) in zip(counts, specs):
        theta = base_angle + ang_off
        r_center = r_frac * max_radius
        sr = sr_frac * max_radius
        st = st_frac * max_radius

        u = np.array([math.cos(theta), math.sin(theta)], dtype=np.float64)
        v = np.array([-math.sin(theta), math.cos(theta)], dtype=np.float64)
        center = np.array([anchor_x, anchor_y], dtype=np.float64) + r_center * u

        # Rejection-sample to stay strictly inside max_radius
        collected = []
        remaining = count
        while remaining > 0:
            dr = rng.normal(0.0, sr, size=remaining * 2)
            dt = rng.normal(0.0, st, size=remaining * 2)
            cand = center[None, :] + dr[:, None] * u[None, :] + dt[:, None] * v[None, :]
            rel = cand - np.array([anchor_x, anchor_y], dtype=np.float64)[None, :]
            inside = np.linalg.norm(rel, axis=1) <= (max_radius * 0.96)
            valid_pts = cand[inside]
            if len(valid_pts) > 0:
                take = valid_pts[:remaining]
                collected.append(take)
                remaining -= len(take)

        pts = np.vstack(collected)
        pts_list.append(pts)
        cluster_meta.append(
            {
                "count": int(count),
                "center_t0": [round(float(center[0]), 2), round(float(center[1]), 2)],
                "radius_from_anchor": round(float(r_center), 2),
                "angle_t0_rad": round(float(theta % (2.0 * math.pi)), 4),
                "sigma_radial": round(float(sr), 2),
                "sigma_tangential": round(float(st), 2),
            }
        )

    positions = np.vstack(pts_list)
    return positions, cluster_meta


def sample_trial_params(family: str, seed: int) -> dict[str, Any]:
    """Deterministically sample valid, zero-clipping parameters for a motion family."""
    rng = np.random.default_rng(seed)
    margin = 36.0

    if family == "rotation":
        cx = float(rng.uniform(460.0, 820.0))
        cy = float(rng.uniform(310.0, 410.0))
        sign = -1.0 if rng.random() < 0.5 else 1.0
        omega = sign * float(rng.uniform(0.4, 1.6))
        max_radius = min(cx, WIDTH - cx, cy, HEIGHT - cy) - margin
        return {
            "family": "rotation",
            "seed": seed,
            "cx": round(cx, 3),
            "cy": round(cy, 3),
            "omega": round(omega, 5),
            "max_radius": round(float(max_radius), 3),
            "anchor_x": round(cx, 3),
            "anchor_y": round(cy, 3),
        }

    if family == "translation":
        speed = float(rng.uniform(15.0, 45.0))
        heading = float(rng.uniform(0.0, 2.0 * math.pi))
        vx = speed * math.cos(heading)
        vy = speed * math.sin(heading)
        max_radius = 145.0
        # Ensure anchor + 7s displacement stays strictly inside margins
        dx7 = vx * TOTAL_SECONDS
        dy7 = vy * TOTAL_SECONDS
        min_x = margin + max_radius + max(0.0, -dx7)
        max_x = WIDTH - margin - max_radius - max(0.0, dx7)
        min_y = margin + max_radius + max(0.0, -dy7)
        max_y = HEIGHT - margin - max_radius - max(0.0, dy7)
        ax = float(rng.uniform(min_x, max_x))
        ay = float(rng.uniform(min_y, max_y))
        return {
            "family": "translation",
            "seed": seed,
            "vx": round(vx, 5),
            "vy": round(vy, 5),
            "speed": round(speed, 5),
            "heading_rad": round(heading, 5),
            "max_radius": max_radius,
            "anchor_x": round(ax, 3),
            "anchor_y": round(ay, 3),
        }

    if family == "oscillation":
        amplitude = float(rng.uniform(30.0, 90.0))
        freq_hz = float(rng.uniform(0.4, 1.2))
        phase = float(rng.uniform(0.0, 2.0 * math.pi))
        max_radius = 180.0
        ax = float(rng.uniform(margin + max_radius + amplitude, WIDTH - margin - max_radius - amplitude))
        ay = float(rng.uniform(margin + max_radius, HEIGHT - margin - max_radius))
        return {
            "family": "oscillation",
            "seed": seed,
            "amplitude": round(amplitude, 4),
            "freq_hz": round(freq_hz, 5),
            "phase": round(phase, 5),
            "max_radius": max_radius,
            "anchor_x": round(ax, 3),
            "anchor_y": round(ay, 3),
        }

    raise ValueError(f"Unsupported motion family: {family}")


def simulate_analytic(
    p0: np.ndarray,
    params: dict[str, Any],
    timestamps: np.ndarray,
) -> np.ndarray:
    """Evaluate exact analytic particle trajectories of shape (T, N, 2)."""
    family = params["family"]
    n_t = len(timestamps)
    n_p = p0.shape[0]
    out = np.empty((n_t, n_p, 2), dtype=np.float64)

    if family == "rotation":
        c = np.array([params["cx"], params["cy"]], dtype=np.float64)
        q0 = p0 - c[None, :]
        omega = float(params["omega"])
        for i, t in enumerate(timestamps):
            ang = omega * float(t)
            ca = math.cos(ang)
            sa = math.sin(ang)
            # Screen coords (+x right, +y down): positive omega is clockwise
            out[i, :, 0] = c[0] + ca * q0[:, 0] - sa * q0[:, 1]
            out[i, :, 1] = c[1] + sa * q0[:, 0] + ca * q0[:, 1]
    elif family == "translation":
        v = np.array([params["vx"], params["vy"]], dtype=np.float64)
        for i, t in enumerate(timestamps):
            out[i] = p0 + float(t) * v[None, :]
    elif family == "oscillation":
        amp = float(params["amplitude"])
        freq = float(params["freq_hz"])
        phi = float(params["phase"])
        x_shift0 = amp * math.sin(phi)
        for i, t in enumerate(timestamps):
            dx = amp * math.sin(2.0 * math.pi * freq * float(t) + phi) - x_shift0
            out[i, :, 0] = p0[:, 0] + dx
            out[i, :, 1] = p0[:, 1]
    else:
        raise ValueError(f"Unsupported family: {family}")

    return out


def encode_mp4(trajectories: np.ndarray, out_mp4: Path, fps: int = FPS) -> None:
    """Encode RGB frames directly into a deterministic metadata-stripped H.264 MP4."""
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
        f"{WIDTH}x{HEIGHT}",
        "-r",
        str(fps),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "16",
        "-preset",
        "medium",
        "-map_metadata",
        "-1",
        "-fflags",
        "+bitexact",
        "-flags:v",
        "+bitexact",
        "-movflags",
        "+faststart",
        str(out_mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    try:
        for i in range(trajectories.shape[0]):
            frame = render_frame(trajectories[i])
            proc.stdin.write(frame.tobytes())
    finally:
        proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg encoding failed with exit code {rc}")


def extract_b0_frames(mp4_path: Path, out_dir: Path, sample_fps: int = 4) -> list[dict[str, Any]]:
    """Decode matched B0-frames PNGs directly from the delivered MP4."""
    out_dir.mkdir(parents=True, exist_ok=True)
    step = FPS // sample_fps
    if FPS % sample_fps != 0:
        raise ValueError(f"sample_fps={sample_fps} must divide {FPS}")

    # Extract exact frame indices 0, step, 2*step, ..., < DELIVERED_FRAMES
    select_expr = f"not(mod(n\\,{step}))"
    pattern = str(out_dir / "frame_%02d.png")
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(mp4_path),
        "-vf",
        f"select='{select_expr}'",
        "-vsync",
        "0",
        "-start_number",
        "0",
        pattern,
    ]
    subprocess.run(cmd, check=True)

    frames_meta: list[dict[str, Any]] = []
    expected_indices = list(range(0, DELIVERED_FRAMES, step))
    for k, frame_idx in enumerate(expected_indices):
        raw_path = out_dir / f"frame_{k:02d}.png"
        t_sec = frame_idx / float(FPS)
        named_path = out_dir / f"frame_{k:02d}_t{t_sec:0.2f}s.png"
        raw_path.rename(named_path)
        frames_meta.append(
            {
                "index": k,
                "source_frame": frame_idx,
                "t_seconds": round(t_sec, 6),
                "filename": named_path.name,
                "sha256": sha256_file(named_path),
            }
        )
    return frames_meta


def generate_trial(
    trial_id: str,
    family: str,
    seed: int,
    trials_root: Path,
    override_params: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Generate a complete sealed trial: 5s delivered MP4, 4fps PNGs, and 7s private ground truth."""
    trial_dir = trials_root / trial_id
    delivered_dir = trial_dir / "delivered"
    private_dir = trial_dir / "private"
    delivered_dir.mkdir(parents=True, exist_ok=True)
    private_dir.mkdir(parents=True, exist_ok=True)

    params = sample_trial_params(family, seed)
    if override_params:
        params.update(override_params)

    # Independent RNG stream for particle constellation (offset seed so params & points decouple)
    constellation_rng = np.random.default_rng(seed + 100_003)
    p0, clusters = sample_asymmetric_constellation(
        constellation_rng,
        anchor_x=float(params["anchor_x"]),
        anchor_y=float(params["anchor_y"]),
        max_radius=float(params["max_radius"]),
        n_particles=NUM_PARTICLES,
    )

    timestamps = np.arange(TOTAL_FRAMES, dtype=np.float64) / float(FPS)
    trajectories = simulate_analytic(p0, params, timestamps)

    # Verify zero clipping across the full 7.0 seconds
    min_x = float(trajectories[:, :, 0].min())
    max_x = float(trajectories[:, :, 0].max())
    min_y = float(trajectories[:, :, 1].min())
    max_y = float(trajectories[:, :, 1].max())
    if min_x < 4.0 or max_x > WIDTH - 4.0 or min_y < 4.0 or max_y > HEIGHT - 4.0:
        raise RuntimeError(
            f"Particle clipping detected over 7s: x=[{min_x:.1f}, {max_x:.1f}], y=[{min_y:.1f}, {max_y:.1f}]"
        )

    delivered_mp4 = delivered_dir / f"{trial_id}.mp4"
    encode_mp4(trajectories[:DELIVERED_FRAMES], delivered_mp4, fps=FPS)
    mp4_sha = sha256_file(delivered_mp4)

    b0_frames = extract_b0_frames(delivered_mp4, delivered_dir / "b0_frames_4fps", sample_fps=4)

    delivered_manifest = {
        "trial_id": trial_id,
        "width": WIDTH,
        "height": HEIGHT,
        "fps": FPS,
        "delivered_seconds": DELIVERED_SECONDS,
        "delivered_frames": DELIVERED_FRAMES,
        "mp4_filename": delivered_mp4.name,
        "mp4_sha256": mp4_sha,
        "b0_frames_4fps": b0_frames,
    }
    (delivered_dir / "manifest.json").write_text(json.dumps(delivered_manifest, indent=2) + "\n")

    ids = np.arange(NUM_PARTICLES, dtype=np.int64)
    np.savez_compressed(
        private_dir / "reference_states.npz",
        ids=ids,
        timestamps=timestamps,
        positions=trajectories,
    )

    ground_truth = {
        "trial_id": trial_id,
        "width": WIDTH,
        "height": HEIGHT,
        "fps": FPS,
        "delivered_seconds": DELIVERED_SECONDS,
        "total_seconds": TOTAL_SECONDS,
        "delivered_frames": DELIVERED_FRAMES,
        "total_frames": TOTAL_FRAMES,
        "num_particles": NUM_PARTICLES,
        "params": params,
        "clusters_t0": clusters,
        "bounds_7s": {
            "min_x": round(min_x, 2),
            "max_x": round(max_x, 2),
            "min_y": round(min_y, 2),
            "max_y": round(max_y, 2),
        },
        "delivered_mp4_sha256": mp4_sha,
    }
    (private_dir / "ground_truth.json").write_text(json.dumps(ground_truth, indent=2) + "\n")
    return ground_truth


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate a Kinesis Phase 0 baseline trial.")
    parser.add_argument("--trial-id", required=True)
    parser.add_argument("--family", choices=["rotation", "translation", "oscillation"], required=True)
    parser.add_argument("--seed", type=int, required=True)
    parser.add_argument(
        "--trials-root",
        type=Path,
        default=Path("experiments/phase0_recreation/trials"),
    )
    args = parser.parse_args()

    gt = generate_trial(args.trial_id, args.family, args.seed, args.trials_root)
    print(json.dumps(gt, indent=2))


if __name__ == "__main__":
    main()
