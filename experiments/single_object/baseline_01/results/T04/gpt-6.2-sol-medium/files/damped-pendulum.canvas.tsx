import { useEffect, useRef, useState, useHostTheme } from 'cursor/canvas';

// Reference angles (radians), sampled every tenth of a second.
const angles = [0.91989,0.89666,0.83168,0.73177,0.60472,0.45926,0.30472,0.14982,0.0039,-0.1265,-0.23517,-0.31891,-0.3756,-0.40481,-0.40854,-0.3889,-0.35006,-0.29587,-0.23064,-0.15962,-0.08727,-0.01806,0.04496,0.09851,0.1406,0.17042,0.18709,0.19163,0.1847,0.16804,0.14442,0.11437,0.08169,0.04798,0.01523,-0.0147,-0.04044,-0.06091,-0.07578,-0.08468,-0.08702,-0.08521,-0.07797,-0.06714,-0.05339,-0.03834,-0.02273,-0.00747,0.00712,0.01929,0.02933,0.03628,0.04088,0.04262,0.04184,0.03878,0.034,0.02774,0.0206,0.01318,0.00609,-0.00052,-0.00663,-0.01125,-0.0149,-0.01697,-0.01782,-0.0177,-0.01635,-0.01437,-0.01149,-0.00836,-0.005,-0.00145,0.00167,0.0046,0.00677,0.00853,0.00968,0.01011,0.01013];
const duration = 8;

function angleAt(time: number) {
  const u = Math.min(duration, Math.max(time, 0)) * 10;
  const i = Math.min(Math.floor(u), angles.length - 2);
  const t = u - i;
  const a = angles[i], b = angles[i + 1];
  const m = i ? (b - angles[i - 1]) / 2 : 0;
  const n = i + 2 < angles.length ? (angles[i + 2] - a) / 2 : 0;
  return a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)));
}

export default function DampedPendulum() {
  const theme = useHostTheme();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const cursor = useRef(0);
  useEffect(() => {
    if (!playing) return;
    let handle = 0;
    let start: number | null = null;
    const offset = cursor.current;
    const animate = (now: number) => {
      start ??= now;
      cursor.current = Math.min(duration, offset + (now - start) / 1000);
      setTime(cursor.current);
      if (cursor.current < duration) handle = requestAnimationFrame(animate);
      else setPlaying(false);
    };
    handle = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(handle);
  }, [playing]);

  const pivotX = 640, pivotY = 144;
  const a = angleAt(time);
  const x = pivotX + Math.sin(a) * 396.4;
  const y = pivotY + Math.cos(a) * 396.4;
  function seek(t: number) {
    setPlaying(false);
    cursor.current = t;
    setTime(t);
  }
  function toggle() {
    if (!playing && cursor.current === duration) {
      cursor.current = 0;
      setTime(0);
    }
    setPlaying(!playing);
  }
  return (
    <main style={{maxWidth: 1280, margin: '0 auto', padding: '16px', color: theme.text.primary}}>
      <svg viewBox="0 0 1280 720" role="img" aria-label="A blue pendulum swings back and forth, gradually slowing" style={{display: 'block', width: '100%', height: 'auto', background: 'rgb(6,14,21)'}}>
        <defs>
          <radialGradient id="bob-light" gradientUnits="userSpaceOnUse" cx="-17" cy="-30" r="68">
            <stop offset="0" stopColor="rgb(98,198,250)" />
            <stop offset="0.515" stopColor="rgb(81,170,236)" />
            <stop offset="1" stopColor="rgb(37,111,202)" />
          </radialGradient>
        </defs>
        <line x1={pivotX} y1={pivotY} x2={x} y2={y} stroke="rgb(170,192,212)" strokeWidth="4.8" />
        <circle cx={pivotX} cy={pivotY} r="8.7" fill="rgb(173,202,220)" />
        <circle cx={pivotX} cy={pivotY} r="4" fill="rgb(18,38,61)" />
        <circle transform={'translate(' + x + ' ' + y + ')'} r="33.9" fill="url(#bob-light)" />
      </svg>
      <div role="group" aria-label="Playback" style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 12}}>
        <button type="button" onClick={toggle} style={{width: 76, flexShrink: 0}}>{playing ? 'Pause' : time >= duration ? 'Replay' : 'Play'}</button>
        <input aria-label="Playback position" type="range" min="0" max={duration} step="0.01" value={time} onChange={(event: { target: { value: string } }) => seek(Number(event.target.value))} style={{flex: 1, minWidth: 0}} />
        <span style={{fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{time.toFixed(2)} / 8.00 s</span>
      </div>
    </main>
  );
}