import {
  Button,
  Pill,
  Row,
  Stack,
  Text,
  useEffect,
  useRef,
  useState,
  useHostTheme,
} from "cursor/canvas";

// Exact geometry and physics extracted from the 1280x720 @ 60fps reference clip
const STAGE_W = 1280;
const STAGE_H = 720;
const PIVOT_X = 640; // 0.50 * W
const PIVOT_Y = 144; // 0.20 * H
const ARM_LENGTH = 396; // 0.55 * H
const BOB_RADIUS = 34;
const PIVOT_RADIUS = 7.5;
const STROKE_WIDTH = 5;

const INITIAL_THETA = 0.9202; // rad (~52.72 deg), released from rest on the right
const GRAVITY_OVER_L = 2400 / ARM_LENGTH; // 6.060606 s^-2 (nonlinear period ~2.694 s)
const CLIP_DURATION = 8.0; // seconds
const MAX_SUBSTEP = 1 / 600; // 600 Hz RK4 substeps for zero energy drift

const BG_COLOR = "#060e15";
const ROD_COLOR = "#a8bfd4";
const PIVOT_STROKE_COLOR = "#acc4d8";
const PIVOT_FILL_COLOR = "#152941";

function rk4Step(theta: number, omega: number, dt: number): [number, number] {
  const k1Th = omega;
  const k1Om = -GRAVITY_OVER_L * Math.sin(theta);

  const k2Th = omega + 0.5 * dt * k1Om;
  const k2Om = -GRAVITY_OVER_L * Math.sin(theta + 0.5 * dt * k1Th);

  const k3Th = omega + 0.5 * dt * k2Om;
  const k3Om = -GRAVITY_OVER_L * Math.sin(theta + 0.5 * dt * k2Th);

  const k4Th = omega + dt * k3Om;
  const k4Om = -GRAVITY_OVER_L * Math.sin(theta + dt * k3Th);

  return [
    theta + (dt / 6) * (k1Th + 2 * k2Th + 2 * k3Th + k4Th),
    omega + (dt / 6) * (k1Om + 2 * k2Om + 2 * k3Om + k4Om),
  ];
}

function advancePendulum(
  theta: number,
  omega: number,
  dt: number
): [number, number] {
  if (dt <= 0) return [theta, omega];
  const steps = Math.max(1, Math.ceil(dt / MAX_SUBSTEP));
  const h = dt / steps;
  let th = theta;
  let om = omega;
  for (let i = 0; i < steps; i++) {
    [th, om] = rk4Step(th, om, h);
  }
  return [th, om];
}

export default function PendulumRecreation() {
  const theme = useHostTheme();

  const [playing, setPlaying] = useState(true);
  const [loopClip, setLoopClip] = useState(false);
  const [telemetry, setTelemetry] = useState({
    time: 0,
    thetaDeg: (INITIAL_THETA * 180) / Math.PI,
  });

  const rodRef = useRef<SVGLineElement | null>(null);
  const bobRef = useRef<SVGCircleElement | null>(null);

  const stateRef = useRef({
    theta: INITIAL_THETA,
    omega: 0,
    elapsed: 0,
    lastFrameTs: null as number | null,
    lastHudTs: 0,
  });

  const applyGeometry = (theta: number) => {
    const bx = PIVOT_X + ARM_LENGTH * Math.sin(theta);
    const by = PIVOT_Y + ARM_LENGTH * Math.cos(theta);
    if (rodRef.current) {
      rodRef.current.setAttribute("x2", bx.toFixed(3));
      rodRef.current.setAttribute("y2", by.toFixed(3));
    }
    if (bobRef.current) {
      bobRef.current.setAttribute("cx", bx.toFixed(3));
      bobRef.current.setAttribute("cy", by.toFixed(3));
    }
  };

  const resetPendulum = () => {
    stateRef.current.theta = INITIAL_THETA;
    stateRef.current.omega = 0;
    stateRef.current.elapsed = 0;
    stateRef.current.lastFrameTs = null;
    applyGeometry(INITIAL_THETA);
    setTelemetry({
      time: 0,
      thetaDeg: (INITIAL_THETA * 180) / Math.PI,
    });
  };

  useEffect(() => {
    applyGeometry(stateRef.current.theta);
  }, []);

  useEffect(() => {
    if (!playing) {
      stateRef.current.lastFrameTs = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      const s = stateRef.current;
      if (s.lastFrameTs === null) {
        s.lastFrameTs = now;
      }
      // Cap frame delta to avoid jumps when tab is backgrounded
      const dt = Math.min((now - s.lastFrameTs) / 1000, 0.05);
      s.lastFrameTs = now;

      const nextElapsed = s.elapsed + dt;
      if (loopClip && nextElapsed >= CLIP_DURATION) {
        const overflow = nextElapsed % CLIP_DURATION;
        s.theta = INITIAL_THETA;
        s.omega = 0;
        const [th, om] = advancePendulum(s.theta, s.omega, overflow);
        s.theta = th;
        s.omega = om;
        s.elapsed = overflow;
      } else {
        const [th, om] = advancePendulum(s.theta, s.omega, dt);
        s.theta = th;
        s.omega = om;
        s.elapsed = nextElapsed;
      }

      applyGeometry(s.theta);

      if (now - s.lastHudTs >= 60) {
        s.lastHudTs = now;
        setTelemetry({
          time: s.elapsed,
          thetaDeg: (s.theta * 180) / Math.PI,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, loopClip]);

  const initialBobX = PIVOT_X + ARM_LENGTH * Math.sin(INITIAL_THETA);
  const initialBobY = PIVOT_Y + ARM_LENGTH * Math.cos(INITIAL_THETA);

  return (
    <Stack gap={16} style={{ padding: 16, maxWidth: 1120, margin: "0 auto" }}>
      <div
        style={{
          width: "100%",
          aspectRatio: "16 / 9",
          backgroundColor: BG_COLOR,
          borderRadius: 8,
          overflow: "hidden",
          border: `1px solid ${theme.stroke.tertiary}`,
        }}
      >
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          width="100%"
          height="100%"
          style={{ display: "block" }}
          role="img"
          aria-label="Nonlinear frictionless pendulum animation"
        >
          <defs>
            <radialGradient id="pendulum-bob-shading" cx="28%" cy="10%" r="92%">
              <stop offset="0%" stopColor="#6ed3ff" />
              <stop offset="50%" stopColor="#51aaec" />
              <stop offset="100%" stopColor="#2f78d6" />
            </radialGradient>
          </defs>

          <rect x={0} y={0} width={STAGE_W} height={STAGE_H} fill={BG_COLOR} />

          <line
            ref={rodRef}
            x1={PIVOT_X}
            y1={PIVOT_Y}
            x2={initialBobX}
            y2={initialBobY}
            stroke={ROD_COLOR}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
          />

          <circle
            cx={PIVOT_X}
            cy={PIVOT_Y}
            r={PIVOT_RADIUS}
            fill={PIVOT_FILL_COLOR}
            stroke={PIVOT_STROKE_COLOR}
            strokeWidth={STROKE_WIDTH}
          />

          <circle
            ref={bobRef}
            cx={initialBobX}
            cy={initialBobY}
            r={BOB_RADIUS}
            fill="url(#pendulum-bob-shading)"
          />
        </svg>
      </div>

      <Row
        align="center"
        justify="space-between"
        wrap
        gap={12}
        style={{ paddingInline: 4 }}
      >
        <Row align="center" gap={8}>
          <Button
            variant="primary"
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? "Pause" : "Play"}
          </Button>
          <Button variant="secondary" onClick={resetPendulum}>
            Reset
          </Button>
          <Button
            variant="ghost"
            onClick={() => setLoopClip((l) => !l)}
          >
            {loopClip ? "Mode: 8.0s Clip Loop" : "Mode: Continuous"}
          </Button>
        </Row>

        <Row align="center" gap={8} wrap>
          <Pill size="sm">{`t = ${telemetry.time.toFixed(2)}s`}</Pill>
          <Pill size="sm">
            {`θ = ${telemetry.thetaDeg >= 0 ? "+" : ""}${telemetry.thetaDeg.toFixed(1)}°`}
          </Pill>
          <Text size="small" tone="tertiary">
            1280×720 · RK4 nonlinear pendulum · T ≈ 2.69s
          </Text>
        </Row>
      </Row>
    </Stack>
  );
}
