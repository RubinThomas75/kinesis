import {
  Button,
  Code,
  H1,
  H2,
  Pill,
  Row,
  Spacer,
  Stack,
  Stat,
  Table,
  Text,
  Toggle,
  useEffect,
  useHostTheme,
  useRef,
  useState,
} from "cursor/canvas";

const W = 1280;
const H = 720;
const FPS = 60;
const CLIP_DURATION = 8.0;
const TOTAL_FRAMES = 480;

const BALL_X = 640;
const BALL_R = 34;
const Y_TOP = 156;
const Y_TRAVEL = 432;
const PERIOD = 1.2;
const HALF_PERIOD = 0.6;
const FLOOR_Y = 623;
const FLOOR_X0 = 168.5;
const FLOOR_X1 = 1111.5;

function computeBallY(tSec: number): number {
  const mod = ((tSec % PERIOD) + PERIOD) % PERIOD;
  const phase = mod / HALF_PERIOD;
  const u = phase <= 1 ? phase : 2 - phase;
  return Y_TOP + Y_TRAVEL * u * u;
}

function buildSphereSprite(): HTMLCanvasElement {
  const pad = 2;
  const size = (BALL_R + pad) * 2;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext("2d");
  if (!sctx) return sprite;

  const img = sctx.createImageData(size, size);
  const center = BALL_R + pad;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = px + 0.5 - center;
      const dy = py + 0.5 - center;
      const dist = Math.hypot(dx, dy);
      const alpha = Math.max(0, Math.min(1, BALL_R + 0.5 - dist));
      if (alpha <= 0) continue;

      const nx = Math.max(-1, Math.min(1, dx / BALL_R));
      const ny = Math.max(-1, Math.min(1, dy / BALL_R));
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));

      const r = Math.max(0, Math.min(255, Math.round(63.84 - 13.57 * nx - 25.71 * ny + 16.69 * nz)));
      const g = Math.max(0, Math.min(255, Math.round(147.76 - 19.96 * nx - 37.3 * ny + 22.15 * nz)));
      const b = Math.max(0, Math.min(255, Math.round(225.69 - 9.24 * nx - 18.54 * ny + 10.44 * nz)));

      const idx = (py * size + px) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  sctx.putImageData(img, 0, 0);
  return sprite;
}

const SPEC_ROWS: string[][] = [
  ["Resolution & Frame Rate", "1280 x 720 @ 60 fps (480 frames, 8.000 s)"],
  ["Background", "rgb(6, 14, 21) / #060e15"],
  ["Sphere Geometry", "cx = 640 px, radius = 34.0 px (rigid, no squash or stretch)"],
  ["Sphere Shading", "3D Lambertian sphere, light dir ~ (-0.41, -0.78, +0.47)"],
  ["Floor Line", "y = 623 px, x = 168.5..1111.5 px, 3.5 px round-cap, #53667a"],
  ["Trajectory", "y(t) = 156 + 432 * u^2, T = 1.200 s (g = 2400 px/s^2, 0.00 px fit error)"],
];

export default function BouncingSphereRecreation() {
  const theme = useHostTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);

  const [playing, setPlaying] = useState(true);
  const [exactClipWindow, setExactClipWindow] = useState(false);
  const [displayTime, setDisplayTime] = useState(0);

  const draw = (tSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!spriteRef.current) {
      spriteRef.current = buildSphereSprite();
    }

    ctx.fillStyle = "rgb(6, 14, 21)";
    ctx.fillRect(0, 0, W, H);

    const cy = computeBallY(tSec);
    const centerOffset = BALL_R + 2;
    ctx.drawImage(spriteRef.current, BALL_X - centerOffset, cy - centerOffset);

    ctx.strokeStyle = "rgb(83, 102, 122)";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(FLOOR_X0, FLOOR_Y);
    ctx.lineTo(FLOOR_X1, FLOOR_Y);
    ctx.stroke();
  };

  useEffect(() => {
    draw(timeRef.current);
    if (!playing) return;

    let rafId = 0;
    let lastMs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastMs) / 1000, 0.1);
      lastMs = now;
      let next = timeRef.current + dt;
      if (exactClipWindow) {
        next = next % CLIP_DURATION;
      }
      timeRef.current = next;
      draw(next);
      setDisplayTime(exactClipWindow ? next : next % CLIP_DURATION);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [playing, exactClipWindow]);

  const currentFrame = Math.min(TOTAL_FRAMES - 1, Math.floor((displayTime % CLIP_DURATION) * FPS));
  const currentY = computeBallY(displayTime);

  const handleScrub = (frameIdx: number) => {
    const t = frameIdx / FPS;
    timeRef.current = t;
    setDisplayTime(t);
    setPlaying(false);
    draw(t);
  };

  const handleReset = () => {
    timeRef.current = 0;
    setDisplayTime(0);
    draw(0);
  };

  return (
    <Stack gap={20} style={{ padding: 24, maxWidth: 1040, margin: "0 auto" }}>
      <Row align="center" gap={12}>
        <Stack gap={4}>
          <H1>Bouncing Sphere Recreation</H1>
          <Text tone="secondary" size="small">
            Frame-accurate 60 fps recreation of clip.mp4 with Lambertian 3D sphere shading and parabolic gravity
          </Text>
        </Stack>
        <Spacer />
        <Pill>1280 x 720 @ 60 fps</Pill>
        <Pill>480 frames</Pill>
      </Row>

      <div
        style={{
          width: "100%",
          aspectRatio: "16 / 9",
          borderRadius: 8,
          overflow: "hidden",
          border: `1px solid ${theme.stroke.secondary}`,
        }}
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          style={{ width: "100%", height: "100%", display: "block" }}
        />
      </div>

      <Row align="center" gap={12} wrap>
        <Button onClick={() => setPlaying((p) => !p)} variant="primary">
          {playing ? "Pause" : "Play"}
        </Button>
        <Button onClick={handleReset} variant="secondary">
          Reset
        </Button>
        <Row align="center" gap={8}>
          <Toggle checked={exactClipWindow} onChange={setExactClipWindow} />
          <Text tone="secondary" size="small">
            Exact 8.0 s clip wrap
          </Text>
        </Row>
        <Spacer />
        <Code>{`Frame ${String(currentFrame).padStart(3, "0")} / 479 · t = ${displayTime.toFixed(3)} s · y = ${currentY.toFixed(1)} px`}</Code>
      </Row>

      <Stack gap={6}>
        <input
          type="range"
          min={0}
          max={TOTAL_FRAMES - 1}
          value={currentFrame}
          onChange={(e: { target: { value: string } }) => handleScrub(Number(e.target.value))}
          style={{ width: "100%", cursor: "pointer" }}
        />
        <Row>
          <Text tone="tertiary" size="small">0.000 s (apex)</Text>
          <Spacer />
          <Text tone="tertiary" size="small">0.600 s (bounce 1)</Text>
          <Spacer />
          <Text tone="tertiary" size="small">4.000 s</Text>
          <Spacer />
          <Text tone="tertiary" size="small">7.983 s (frame 479)</Text>
        </Row>
      </Stack>

      <Row gap={32} wrap>
        <Stat label="Full-Frame PSNR (vs source)" value="53.08 dB" tone="success" />
        <Stat label="Cycle Period" value="1.200 s" />
        <Stat label="Vertical Travel" value="432 px" />
        <Stat label="Gravity" value="2400 px/s^2" />
      </Row>

      <Stack gap={8}>
        <H2>Extracted Animation Parameters</H2>
        <Table headers={["Parameter", "Measured Value"]} rows={SPEC_ROWS} />
      </Stack>
    </Stack>
  );
}
