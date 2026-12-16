function createSimulation() {
  const REF_W = 1280;
  const REF_H = 720;
  const CX0 = 680.534;
  const CY0 = 311.570;
  const OMEGA = -1.42947;

  const CLUSTERS = [
    { x: 732.423, y: 118.931, sx: 22, sy: 34, rot: -0.06, n: 215 },
    { x: 730.423, y: 88.931, sx: 15, sy: 13, rot: 0.0, n: 25 },
    { x: 507.634, y: 319.03, sx: 15, sy: 38, rot: -0.42, n: 100 },
    { x: 542.634, y: 409.03, sx: 29, sy: 26, rot: 0.2, n: 190 },
    { x: 637.423, y: 408.931, sx: 30, sy: 28, rot: 0.02, n: 210 },
    { x: 782.423, y: 358.931, sx: 21, sy: 19, rot: -0.08, n: 155 },
    { x: 912.423, y: 310.931, sx: 13, sy: 25, rot: 0.28, n: 105 },
  ];

  let origin = [];
  let cx = CX0;
  let cy = CY0;

  function makeRng(seed) {
    let a = (typeof seed === "number" && isFinite(seed) ? seed : 0) | 0;
    a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
    a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
    a = (a ^ (a >>> 16)) >>> 0;
    if (a === 0) a = 0x6d2b79f5;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function sampleUnit(rng) {
    let z0 = 0;
    let z1 = 0;
    for (let k = 0; k < 16; k++) {
      const u1 = rng();
      const u2 = rng();
      const mag = Math.sqrt(-2 * Math.log(u1 < 1e-12 ? 1e-12 : u1));
      const ang = u2 * 6.283185307179586;
      z0 = mag * Math.cos(ang);
      z1 = mag * Math.sin(ang);
      if (z0 * z0 + z1 * z1 <= 9) break;
    }
    return [z0, z1];
  }

  function initialize(seed, width, height) {
    const w = typeof width === "number" && width > 0 ? width : REF_W;
    const h = typeof height === "number" && height > 0 ? height : REF_H;
    const sX = w / REF_W;
    const sY = h / REF_H;
    cx = CX0 * sX;
    cy = CY0 * sY;

    const rng = makeRng(seed);
    const pts = [];
    let id = 0;

    for (let c = 0; c < CLUSTERS.length; c++) {
      const cluster = CLUSTERS[c];
      const co = Math.cos(cluster.rot);
      const si = Math.sin(cluster.rot);
      for (let i = 0; i < cluster.n; i++) {
        const z = sampleUnit(rng);
        const lx = z[0] * cluster.sx;
        const ly = z[1] * cluster.sy;
        const x = cluster.x + co * lx - si * ly;
        const y = cluster.y + si * lx + co * ly;
        pts.push({ id: id++, x: x * sX, y: y * sY });
      }
    }

    origin = pts;
  }

  function particlesAt(tSeconds) {
    const t = typeof tSeconds === "number" && isFinite(tSeconds) ? tSeconds : 0;
    const theta = OMEGA * t;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const out = new Array(origin.length);
    for (let i = 0; i < origin.length; i++) {
      const p = origin[i];
      const dx = p.x - cx;
      const dy = p.y - cy;
      out[i] = {
        id: p.id,
        x: cx + cosT * dx - sinT * dy,
        y: cy + sinT * dx + cosT * dy,
      };
    }
    return out;
  }

  initialize(0, REF_W, REF_H);
  return { initialize: initialize, particlesAt: particlesAt };
}

(function (g) {
  if (g) g.createSimulation = createSimulation;
})(
  typeof globalThis !== "undefined"
    ? globalThis
    : typeof window !== "undefined"
      ? window
      : this
);
