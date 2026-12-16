function createSimulation() {
  const W0 = 1280, H0 = 720;
  const CX = 675, CY = 312.5;
  const OMEGA = 1.43; // rad/s, counter-clockwise on screen

  const CLUSTERS = [
    { n: 180, lobes: [[616, 140, 16, 15, 0.0, 1.0]] },
    { n: 230, lobes: [[466, 376, 12, 11, 0.98, 0.5], [496, 412, 13, 11, 0.98, 0.5]] },
    { n: 270, lobes: [[571, 421, 16, 14, 0.0, 0.55], [598, 402, 15, 14, 0.3, 0.45]] },
    { n: 190, lobes: [[725, 377.5, 14, 13, 0.0, 1.0]] },
    { n: 130, lobes: [[910, 327.5, 9, 13, 0.15, 1.0]] }
  ];

  let base = [];
  let sx = 1, sy = 1;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initialize(seed, width, height) {
    const rnd = mulberry32((seed >>> 0) ^ 0x9E3779B9);
    const gauss = () => {
      let u = 0, v = 0;
      while (u <= 1e-12) u = rnd();
      v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    sx = (width || W0) / W0;
    sy = (height || H0) / H0;
    base = [];
    let id = 0;
    for (const c of CLUSTERS) {
      const totalW = c.lobes.reduce((s, l) => s + l[5], 0);
      for (let i = 0; i < c.n; i++) {
        let r = rnd() * totalW, lobe = c.lobes[0];
        for (const l of c.lobes) { if (r < l[5]) { lobe = l; break; } r -= l[5]; }
        const [lx, ly, lsx, lsy, ang] = lobe;
        const wide = rnd() < 0.08 ? 2.3 : 1.0;
        const gx = gauss() * lsx * wide, gy = gauss() * lsy * wide;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const px = lx + gx * ca - gy * sa;
        const py = ly + gx * sa + gy * ca;
        base.push({ id: id++, dx: px - CX, dy: py - CY });
      }
    }
  }

  function particlesAt(tSeconds) {
    const t = Number.isFinite(tSeconds) ? tSeconds : 0;
    const a = OMEGA * t;
    const c = Math.cos(a), s = Math.sin(a);
    const out = new Array(base.length);
    for (let i = 0; i < base.length; i++) {
      const p = base[i];
      const x = CX + p.dx * c + p.dy * s;
      const y = CY - p.dx * s + p.dy * c;
      out[i] = { id: p.id, x: x * sx, y: y * sy };
    }
    return out;
  }

  initialize(1, W0, H0);
  return { initialize, particlesAt };
}
