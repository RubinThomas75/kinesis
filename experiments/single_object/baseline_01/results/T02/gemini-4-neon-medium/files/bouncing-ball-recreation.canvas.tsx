import {
  Button,
  Divider,
  H1,
  Pill,
  Row,
  Spacer,
  Stack,
  Stat,
  Text,
  useEffect,
  useRef,
  useState,
  useHostTheme,
} from "cursor/canvas";

const WIDTH = 1280;
const HEIGHT = 720;
const DURATION = 8.0;
const FPS = 60;

// Exact parameters reverse-engineered from the 480-frame reference clip
const BALL_X = 640;
const BALL_RADIUS = 34;
const Y0 = 156;
const REST_Y = 588;
const GRAVITY = 2400; // px / s^2
const RESTITUTION = 0.84;

const FLOOR_Y = 623;
const FLOOR_X1 = 170;
const FLOOR_X2 = 1110;

function computeBallY(tSec: number): number {
  const t = Math.max(0, Math.min(DURATION, tSec));
  const drop = REST_Y - Y0;
  const t0 = Math.sqrt((2 * drop) / GRAVITY); // 0.6000 s

  if (t <= t0) {
    return Y0 + 0.5 * GRAVITY * t * t;
  }

  let tRem = t - t0;
  let v = GRAVITY * t0 * RESTITUTION;

  for (let i = 0; i < 120; i++) {
    const bounceDur = (2 * v) / GRAVITY;
    if (bounceDur < 1e-5) {
      return REST_Y;
    }
    if (tRem <= bounceDur) {
      const h = v * tRem - 0.5 * GRAVITY * tRem * tRem;
      return REST_Y - Math.max(0, h);
    }
    tRem -= bounceDur;
    v *= RESTITUTION;
  }

  return REST_Y;
}

const SPEEDS = [0.5, 1, 2] as const;

export default function BouncingBallRecreation() {
  const theme = useHostTheme();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const loopRef = useRef(false);
  const speedRef = useRef(1);

  playingRef.current = playing;
  loopRef.current = loop;
  speedRef.current = speed;

  useEffect(() => {
    let rafId = 0;
    let lastTs: number | null = null;

    const tick = (ts: number) => {
      if (lastTs !== null && playingRef.current) {
        const dt = Math.min(0.05, (ts - lastTs) / 1000) * speedRef.current;
        let next = timeRef.current + dt;
        if (next >= DURATION) {
          if (loopRef.current) {
            next = next % DURATION;
          } else {
            next = DURATION;
            setPlaying(false);
          }
        }
        timeRef.current = next;
        setTime(next);
      }
      lastTs = ts;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleRestart = () => {
    timeRef.current = 0;
    setTime(0);
    setPlaying(true);
  };

  const handleTogglePlay = () => {
    if (!playing && timeRef.current >= DURATION - 1e-4) {
      timeRef.current = 0;
      setTime(0);
    }
    setPlaying((p) => !p);
  };

  const handleScrub = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(DURATION, nextTime));
    timeRef.current = clamped;
    setTime(clamped);
  };

  const ballY = computeBallY(time);
  const frameIndex = Math.min(480, Math.round(time * FPS));

  return (
    <Stack gap={16} style={{ padding: 20, maxWidth: 1040, margin: "0 auto" }}>
      <Row align="center" gap={12}>
        <H1>Bouncing Ball Recreation</H1>
        <Spacer />
        <Text style={{ color: theme.text.secondary, fontSize: 12 }}>
          1280 × 720 · 60 fps · 8.00 s
        </Text>
      </Row>

      <div
        style={{
          width: "100%",
          aspectRatio: "16 / 9",
          borderRadius: 8,
          overflow: "hidden",
          border: `1px solid ${theme.stroke.secondary}`,
          background: "#060e15",
        }}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          width="100%"
          height="100%"
          style={{ display: "block" }}
          role="img"
          aria-label="Bouncing sky-blue sphere on a horizontal line"
        >
          <defs>
            <radialGradient
              id="sphere-shading"
              cx="30%"
              cy="15%"
              fx="30%"
              fy="15%"
              r="125%"
            >
              <stop offset="0%" stopColor="#6ad0ff" />
              <stop offset="100%" stopColor="#1b5dc7" />
            </radialGradient>
          </defs>

          <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="#060e15" />

          <line
            x1={FLOOR_X1}
            y1={FLOOR_Y}
            x2={FLOOR_X2}
            y2={FLOOR_Y}
            stroke="#52677c"
            strokeWidth={3.5}
            strokeLinecap="round"
          />

          <circle
            cx={BALL_X}
            cy={ballY}
            r={BALL_RADIUS}
            fill="url(#sphere-shading)"
          />
        </svg>
      </div>

      <Stack gap={10}>
        <Row align="center" gap={8} wrap>
          <Button variant="primary" onClick={handleTogglePlay}>
            {playing ? "Pause" : time >= DURATION - 1e-4 ? "Replay" : "Play"}
          </Button>
          <Button variant="secondary" onClick={handleRestart}>
            Restart
          </Button>
          <Pill active={loop} onClick={() => setLoop((v) => !v)}>
            {loop ? "Loop: On" : "Loop: Off"}
          </Pill>
          <Spacer />
          <Row align="center" gap={6}>
            {SPEEDS.map((s) => (
              <Pill
                key={s}
                size="sm"
                active={speed === s}
                onClick={() => setSpeed(s)}
              >
                {s}×
              </Pill>
            ))}
          </Row>
        </Row>

        <Row align="center" gap={12}>
          <input
            type="range"
            min={0}
            max={DURATION}
            step={1 / FPS}
            value={time}
            onChange={(e: { target: { value: string } }) =>
              handleScrub(Number(e.target.value))
            }
            aria-label="Timeline scrubber"
            style={{
              flex: 1,
              accentColor: theme.accent.primary,
              cursor: "pointer",
            }}
          />
          <Text
            style={{
              color: theme.text.secondary,
              fontSize: 12,
              fontVariantNumeric: "tabular-nums",
              minWidth: 132,
              textAlign: "right",
            }}
          >
            {time.toFixed(2)}s / {DURATION.toFixed(2)}s · f{frameIndex}
          </Text>
        </Row>
      </Stack>

      <Divider />

      <Row gap={24} wrap>
        <Stat value="2400 px/s²" label="Gravity (g)" />
        <Stat value="0.84" label="Restitution (e)" />
        <Stat value="432 px" label="Initial drop" />
        <Stat value="0.60 s" label="First impact" />
        <Stat value="6.90 s" label="Settle time" />
      </Row>
    </Stack>
  );
}
