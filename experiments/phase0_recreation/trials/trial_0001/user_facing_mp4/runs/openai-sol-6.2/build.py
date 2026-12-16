"""Export an offline procedural player and MP4 for the trial_0001 rotation."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np

from experiments.phase0_recreation.harness import generator


def build(output_dir: Path, *, include_video: bool = True) -> None:
    seed = 1001
    motion = generator.sample_trial_params("rotation", seed)
    points, _ = generator.sample_asymmetric_constellation(
        np.random.default_rng(seed + 100_003),
        motion["cx"],
        motion["cy"],
        motion["max_radius"],
    )

    # Export the renderer's exact RGB stamp. The browser applies it to new
    # positions calculated from the rigid motion; it loads no video or frames.
    half = math.ceil(generator.GRAIN_RADIUS_PX + 1)
    side = 2 * half + 1
    stamp = generator.render_frame(np.array([[half, half]]), width=side, height=side)
    ys, xs = np.nonzero(stamp[:, :, 0])
    scene = {
        "width": generator.WIDTH,
        "height": generator.HEIGHT,
        "fps": generator.FPS,
        "frames": generator.DELIVERED_FRAMES,
        "pivot": [motion["cx"], motion["cy"]],
        "omega": motion["omega"],
        "particles": points.tolist(),
        "stamp": [
            [int(x) - half, int(y) - half, *stamp[y, x].tolist()]
            for y, x in zip(ys, xs)
        ],
    }

    template = Path(__file__).with_name("player.html").read_text(encoding="utf-8")
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "index.html").write_text(
        template.replace("__SCENE_JSON__", json.dumps(scene, separators=(",", ":"))),
        encoding="utf-8",
    )

    if include_video:
        timestamps = np.arange(generator.DELIVERED_FRAMES) / generator.FPS
        trajectories = generator.simulate_analytic(points, motion, timestamps)
        generator.encode_mp4(trajectories, output_dir / "recreated-animation.mp4")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--html-only", action="store_true", help="Skip FFmpeg encoding.")
    args = parser.parse_args()
    build(args.output_dir, include_video=not args.html_only)


if __name__ == "__main__":
    main()
