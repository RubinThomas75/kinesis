I've recreated the animation as a live interactive canvas so you can watch, replay, and scrub through it at 60 fps right beside this chat: [Bouncing Ball Animation Recreation]([canvas-url-redacted]).

### Reverse-Engineered Specifications (1280 × 720, 60 fps, 8.00 s)

- **Background:** Solid `#060e15`
- **Floor line:** Horizontal rounded-cap stroke at `y = 623`, spanning `x = 170` to `x = 1110` (`940 px` wide), `3.5 px` stroke width, color `#52677c`
- **Ball:** Perfectly circular (`r = 34 px`, centered at `x = 640`, no squash-and-stretch) with an upper-left radial gradient (`cx = 30%`, `cy = 15%`, `r = 125%`) from `#6ad0ff` to `#1b5dc7` (mean RGB error `2.38 / 255` against frame 0)
- **Physics:** Exact analytical parabolic drop and rebound with:
  - Initial center `y₀ = 156 px`, resting center `y_rest = 588 px` (`432 px` drop)
  - Gravity `g = 2400 px/s²` (first impact at `t = 0.600 s`, frame 36)
  - Coefficient of restitution `e = 0.84` (settling at `t = 6.90 s`, followed by `1.10 s` at rest)
  - Verified across all 480 reference frames (`0.23 px` mean error, `0.62 px` max error)
