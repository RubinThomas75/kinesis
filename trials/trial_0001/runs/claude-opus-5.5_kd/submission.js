function createSimulation() {
  const CX = 680.534, CY = 311.570, OMEGA = -1.42947;
  let base = [];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CLUSTERS = [
    [616, 140, 20, 17, 1.45, 120],
    [622, 138, 11, 10, 0.0, 85],
    [466, 376, 16, 9, 1.0, 95],
    [490, 405, 17, 9, 1.05, 110],
    [480, 392, 30, 13, 1.0, 35],
    [570, 420, 18, 13, 0.3, 120],
    [596, 410, 18, 12, -0.2, 110],
    [582, 416, 32, 20, 0.0, 45],
    [722, 378, 15, 13, 0.2, 165],
    [911, 328, 13, 7, 1.5, 115],
  ];

  function gauss(rng) {
    let u = 0, v = 0;
    while (u < 1e-12) u = rng();
    v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  return {
    initialize(seed, width, height) {
      const rng = mulberry32((seed >>> 0) ^ 0x9E3779B9);
      const sx = (width || 1280) / 1280, sy = (height || 720) / 720;
      base = [];
      let id = 0;
      for (const [cx, cy, a, b, ang, n] of CLUSTERS) {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        for (let i = 0; i < n; i++) {
          let g1 = gauss(rng), g2 = gauss(rng);
          if (rng() < 0.05) { g1 *= 1.8; g2 *= 1.8; }
          g1 = Math.max(-4, Math.min(4, g1));
          g2 = Math.max(-4, Math.min(4, g2));
          const lx = g1 * a, ly = g2 * b;
          const x = cx + lx * ca - ly * sa;
          const y = cy + lx * sa + ly * ca;
          base.push({ id: id++, x: x * sx, y: y * sy });
        }
      }
      this._cx = CX * sx;
      this._cy = CY * sy;
    },

    particlesAt(tSeconds) {
      const t = Number.isFinite(tSeconds) ? tSeconds : 0;
      const th = OMEGA * t;
      const c = Math.cos(th), s = Math.sin(th);
      const cx = this._cx !== undefined ? this._cx : CX;
      const cy = this._cy !== undefined ? this._cy : CY;
      const out = new Array(base.length);
      for (let i = 0; i < base.length; i++) {
        const p = base[i];
        const dx = p.x - cx, dy = p.y - cy;
        out[i] = { id: p.id, x: cx + c * dx - s * dy, y: cy + s * dx + c * dy };
      }
      return out;
    },
  };
}

if (typeof window !== "undefined") window.createSimulation = createSimulation;
if (typeof globalThis !== "undefined") globalThis.createSimulation = createSimulation;
