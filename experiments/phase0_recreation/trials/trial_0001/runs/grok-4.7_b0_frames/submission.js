function createSimulation() {
  const REF_W = 1280;
  const REF_H = 720;
  const PERIOD = 4.25;
  const OMEGA = (Math.PI * 2) / PERIOD;

  const CLUSTERS = [
    { x: 650, y: 155, sx: 23, sy: 23, ang: 0 },
    { x: 540, y: 385, sx: 40, sy: 13, ang: 1.17 },
    { x: 635, y: 430, sx: 27, sy: 27, ang: 0 },
    { x: 785, y: 350, sx: 18, sy: 18, ang: 0 },
    { x: 895, y: 260, sx: 15, sy: 15, ang: 0 },
  ];

  let cx = 0;
  let cy = 0;
  let base = [];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function unitGaussian(rng) {
    let u = rng();
    if (u < 1e-12) u = 1e-12;
    const v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * v);
  }

  return {
    initialize(seed, width, height) {
      const rng = mulberry32(seed);
      const kx = width / REF_W;
      const ky = height / REF_H;

      let sxn = 0;
      let syn = 0;
      let sn = 0;
      for (let i = 0; i < CLUSTERS.length; i++) {
        const c = CLUSTERS[i];
        const n = 200;
        sxn += c.x * n;
        syn += c.y * n;
        sn += n;
      }
      const ccx = sxn / sn;
      const ccy = syn / sn;
      cx = ccx * kx;
      cy = ccy * ky;

      base = [];
      let id = 0;
      for (let k = 0; k < CLUSTERS.length; k++) {
        const c = CLUSTERS[k];
        const ca = Math.cos(c.ang);
        const sa = Math.sin(c.ang);
        const bdx = (c.x - ccx) * kx;
        const bdy = (c.y - ccy) * ky;
        for (let i = 0; i < 200; i++) {
          let u;
          let v;
          let tries = 0;
          do {
            u = unitGaussian(rng);
            v = unitGaussian(rng);
            tries++;
          } while (u * u + v * v > 7.84 && tries < 8);
          const lx = u * c.sx;
          const ly = v * c.sy;
          base.push({
            id: id++,
            dx: bdx + (lx * ca - ly * sa) * kx,
            dy: bdy + (lx * sa + ly * ca) * ky,
          });
        }
      }
    },

    particlesAt(tSeconds) {
      const th = OMEGA * tSeconds;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const out = new Array(base.length);
      for (let i = 0; i < base.length; i++) {
        const p = base[i];
        out[i] = {
          id: p.id,
          x: cx + p.dx * c + p.dy * s,
          y: cy - p.dx * s + p.dy * c,
        };
      }
      return out;
    },
  };
}

if (typeof globalThis !== "undefined") {
  globalThis.createSimulation = createSimulation;
}
