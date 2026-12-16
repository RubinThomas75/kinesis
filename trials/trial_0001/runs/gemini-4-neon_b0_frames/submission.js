function createSimulation() {
  const REF_WIDTH = 1280;
  const REF_HEIGHT = 720;

  const PIVOT_X = 679;
  const PIVOT_Y = 310;
  const OMEGA = -(2 * Math.PI) / 4.40; // ~ -1.4280 rad/s

  const CLUSTERS = [
    { x: 618, y: 137, count: 195, sigmaMajor: 21.0, sigmaMinor: 16.0, angle: 1.35 },
    { x: 913, y: 325, count: 100, sigmaMajor: 14.5, sigmaMinor: 12.5, angle: 1.50 },
    { x: 726, y: 378, count: 155, sigmaMajor: 16.5, sigmaMinor: 16.0, angle: 0.0 },
    { x: 584, y: 418, count: 305, sigmaMajor: 24.0, sigmaMinor: 17.0, angle: -0.58 },
    { x: 477, y: 392, count: 245, sigmaMajor: 27.5, sigmaMinor: 12.5, angle: 1.01 }
  ];

  function createRng(seed) {
    let state = (Number(seed) | 0) >>> 0;
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function nextGaussianPair(rng) {
    let u1 = rng();
    if (u1 < 1e-12) u1 = 1e-12;
    const u2 = rng();
    const r = Math.sqrt(-2.0 * Math.log(u1));
    const phi = 2.0 * Math.PI * u2;
    return [r * Math.cos(phi), r * Math.sin(phi)];
  }

  let pivotX = PIVOT_X;
  let pivotY = PIVOT_Y;
  let baseParticles = [];

  function initialize(seed, width, height) {
    const w = Number.isFinite(width) && width > 0 ? width : REF_WIDTH;
    const h = Number.isFinite(height) && height > 0 ? height : REF_HEIGHT;
    const scale = Math.min(w / REF_WIDTH, h / REF_HEIGHT);
    const offsetX = (w - REF_WIDTH * scale) * 0.5;
    const offsetY = (h - REF_HEIGHT * scale) * 0.5;

    pivotX = offsetX + PIVOT_X * scale;
    pivotY = offsetY + PIVOT_Y * scale;

    const rng = createRng(seed);
    const particles = [];
    let id = 0;

    for (let c = 0; c < CLUSTERS.length; c++) {
      const cluster = CLUSTERS[c];
      const cosA = Math.cos(cluster.angle);
      const sinA = Math.sin(cluster.angle);

      for (let i = 0; i < cluster.count; i++) {
        const [zMajor, zMinor] = nextGaussianPair(rng);
        const localMajor = zMajor * cluster.sigmaMajor;
        const localMinor = zMinor * cluster.sigmaMinor;

        const x0 = cluster.x + localMajor * cosA - localMinor * sinA;
        const y0 = cluster.y + localMajor * sinA + localMinor * cosA;

        particles.push({
          id: id++,
          rx: (x0 - PIVOT_X) * scale,
          ry: (y0 - PIVOT_Y) * scale
        });
      }
    }

    baseParticles = particles;
  }

  function particlesAt(tSeconds) {
    if (baseParticles.length === 0) {
      initialize(1, REF_WIDTH, REF_HEIGHT);
    }

    const t = Number.isFinite(tSeconds) ? tSeconds : 0;
    const theta = OMEGA * t;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const n = baseParticles.length;
    const result = new Array(n);

    for (let i = 0; i < n; i++) {
      const p = baseParticles[i];
      result[i] = {
        id: p.id,
        x: pivotX + p.rx * cosT - p.ry * sinT,
        y: pivotY + p.rx * sinT + p.ry * cosT
      };
    }

    return result;
  }

  return {
    initialize,
    particlesAt
  };
}
