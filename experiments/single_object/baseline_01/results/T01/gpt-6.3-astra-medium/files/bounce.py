"""Render the eight-second bounce with NumPy and FFmpeg."""
import subprocess
import sys
import numpy as np

stage = np.full((720, 1280, 3), [6, 14, 21], dtype=np.uint8)
stage[622:625, 169:1112] = [83, 102, 122]
stage[622::2, 169:170][:2] = [44, 58, 71]
y, x = np.mgrid[-35:36, -35:36]
with subprocess.Popen([
    "ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format",
    "rgb24", "-video_size", "1280x720", "-framerate", "60", "-i", "-",
    "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", "-movflags",
    "+faststart", sys.argv[1] if len(sys.argv) > 1 else "bounce.mp4"
], stdin=subprocess.PIPE) as encoder:
    for frame in range(480):
        phase = frame % 72
        center = 156 + min(phase, 72-phase)**2/3
        dy = y - (center - int(center))
        r = np.hypot(x+14, dy+17)[..., None]
        color = [97,195,248] - r*[.329,.534,.23] - r*r*[.012,.0165,.0085]
        opacity = np.clip(34.3 - np.hypot(x, dy), 0, 1)[..., None]
        image = stage.copy()
        patch = image[int(center)-35:int(center)+36, 605:676]
        patch[:] = np.rint(patch*(1-opacity) + color*opacity)
        encoder.stdin.write(memoryview(image))
if encoder.returncode:
    sys.exit(encoder.returncode)
