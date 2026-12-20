import { useEffect, useRef, useState, useHostTheme } from "cursor/canvas";

const DURATION = 8;
const LAST_FRAME = DURATION - 1 / 60;
const PIVOT = { x: 640, y: 144 };
const LENGTH = 396;
const BACKGROUND = "rgb(6, 14, 21)";

function bobPosition(seconds: number) {
  // The small third harmonic preserves the reference's non-sinusoidal swing.
  const phase = 2.33236 * Math.min(seconds, LAST_FRAME);
  const angle = 0.92305 * Math.cos(phase) + 0.00088 * Math.sin(phase)
    - 0.00421 * Math.cos(3 * phase) + 0.00008 * Math.cos(5 * phase);
  return {
    x: PIVOT.x + LENGTH * Math.sin(angle),
    y: PIVOT.y + LENGTH * Math.cos(angle),
  };
}

export default function PendulumRecreation() {
  const theme = useHostTheme();
  const [time, setTime] = useState(0);
  const clock = useRef(0);
  const [playing, setPlaying] = useState(() =>
    typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - clock.current * 1000;
    let request = 0;
    function step(now: number) {
      const next = Math.max(0, Math.min(DURATION, (now - start) / 1000));
      clock.current = next;
      setTime(next);
      if (next < DURATION) request = requestAnimationFrame(step);
      else setPlaying(false);
    }
    request = requestAnimationFrame(step);
    return () => cancelAnimationFrame(request);
  }, [playing]);

  function seek(next: number) {
    setPlaying(false);
    clock.current = next;
    setTime(next);
  }
  function toggle() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (clock.current >= DURATION) {
      clock.current = 0;
      setTime(0);
    }
    setPlaying(true);
  }

  const bob = bobPosition(time);
  const action = playing ? "Pause" : time >= DURATION ? "Replay" : "Play";
  return (
    <main style={{ display: "grid", justifyItems: "center", background: theme.bg.editor }}>
      <div style={{ width: "min(100%, calc(177.7778dvh - 82px))" }}>
        <svg viewBox="0 0 1280 720" role="img" aria-label="A blue pendulum swinging side to side from a small silver ring" style={{ display: "block", width: "100%", aspectRatio: "16 / 9" }}>
          <defs>
            <radialGradient id="bob-shading" gradientUnits="userSpaceOnUse" cx="-14" cy="-25" r="64">
              <stop offset="0" stopColor="rgb(98, 198, 249)" />
              <stop offset="0.15625" stopColor="rgb(96, 192, 247)" />
              <stop offset="0.3125" stopColor="rgb(90, 184, 243)" />
              <stop offset="0.46875" stopColor="rgb(82, 173, 238)" />
              <stop offset="0.625" stopColor="rgb(72, 158, 231)" />
              <stop offset="0.78125" stopColor="rgb(59, 141, 222)" />
              <stop offset="0.921875" stopColor="rgb(47, 122, 212)" />
              <stop offset="1" stopColor="rgb(39, 110, 206)" />
            </radialGradient>
          </defs>
          <rect width="1280" height="720" fill={BACKGROUND} />
          <line x1={PIVOT.x} y1={PIVOT.y} x2={bob.x} y2={bob.y} stroke="rgb(165, 189, 210)" strokeWidth="5.4" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r="7" fill={BACKGROUND} stroke="rgb(170, 197, 216)" strokeWidth="5" />
          <g transform={`translate(${bob.x} ${bob.y})`}>
            <circle r="34.2" fill="url(#bob-shading)" />
          </g>
        </svg>
        <div role="group" aria-label="Playback controls" style={{ display: "flex", alignItems: "center", gap: 12, height: 46, padding: "0 12px", color: theme.text.primary, font: "12px system-ui, sans-serif" }}>
          <button type="button" onClick={toggle} style={{ minWidth: 62, padding: "4px 8px", border: `1px solid ${theme.stroke.primary}`, borderRadius: 4, color: theme.text.primary, background: theme.fill.tertiary, cursor: "pointer" }}>{action}</button>
          <input type="range" aria-label="Playback position" aria-valuetext={`${time.toFixed(1)} seconds of 8`} min={0} max={DURATION} step={1 / 60} value={time} onChange={(event: { currentTarget: HTMLInputElement }) => seek(Number(event.currentTarget.value))} style={{ flex: 1, minWidth: 0, accentColor: theme.accent.primary }} />
          <span aria-hidden="true" style={{ flexShrink: 0, color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>{time.toFixed(1)} / 8.0 s</span>
        </div>
      </div>
    </main>
  );
}
