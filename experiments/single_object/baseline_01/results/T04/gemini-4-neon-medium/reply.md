I have watched and analyzed the reference video and recreated the animation as a standalone HTML5 Canvas app and a rendered 60 fps video.

### Deliverables
- **Interactive web recreation:** `/agent/index.html` (also served locally on `http://127.0.0.1:8000/` via the `pendulum-server` tmux session)
  - Plays the exact 8.0-second, 1280×720 animation on load (non-looping by default to match the reference).
  - Includes minimal floating controls for Play/Pause (`Space`), Replay (`R`), timeline scrubbing (`0.00s`–`8.00s`), and an optional Loop toggle.
  - Supports `?headless=1` and `window.renderAt(t)` for deterministic frame capture.
- **Rendered video:** `/agent/pendulum.mp4` (1280×720, 60 fps, 480 frames, H.264)

### Measured Parameters & Verification
Frame-by-frame analysis of all 480 frames of the reference clip showed that the motion follows the exact nonlinear damped pendulum ODE \(\ddot{\theta} + c\dot{\theta} + \omega_0^2 \sin\theta = 0\) rather than a small-angle linear approximation:

- **Physics (RK4 @ 240 Hz):** \(\theta_0 = 0.920591\text{ rad}\) (\(52.75^\circ\)), \(\dot{\theta}_0 = -0.001656\text{ rad/s}\), \(c = 1.159771\text{ s}^{-1}\), \(\omega_0^2 = 6.058750\text{ s}^{-2}\)
- **Trajectory accuracy:** `0.110 px` RMSE (`0.228 px` max error) across all 480 frames
- **Geometry & styling:**
  - Background: `#060e15`
  - Pivot: `(640, 144)`, radius `7 px`, `5 px` `#abc6d8` stroke, `#162b40` inner fill
  - Rod: `396 px` length, `5 px` `#a5bfd4` stroke drawn behind the pivot ring and bob
  - Bob: `34 px` radius with a fixed world-space top-left radial gradient (`#64c3f9` → `#4ea8eb` → `#2670cf`)
- **Full-video comparison (`/agent/pendulum.mp4` vs reference):** `39.58 dB` PSNR (`1.11 / 255` mean absolute pixel error across all 480 frames)
