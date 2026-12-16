function createSimulation() {
  const BASE_WIDTH = 1280;
  const BASE_HEIGHT = 720;

  const CX = 680.534;
  const CY = 311.570;
  const OMEGA = -1.42947;

  const CLUSTERS = [
    { cx: 617, cy: 142, sigmaMajor: 22.5, sigmaMinor: 15.5, angleDeg: 76, count: 200 },
    { cx: 478, cy: 396, sigmaMajor: 31.5, sigmaMinor: 13.5, angleDeg: 57, count: 240 },
    { cx: 585, cy: 417, sigmaMajor: 26.5, sigmaMinor: 20.5, angleDeg: -28, count: 275 },
    { cx: 723, cy: 378, sigmaMajor: 18.0, sigmaMinor: 16.0, angleDeg: 35, count: 170 },
    { cx: 912, cy: 325, sigmaMajor: 14.5, sigmaMinor: 13.0, angleDeg: 85, count: 115 },
  ];

  let initialized = false;
  let scaleX = 1;
  let scaleY = 1;
  let baseParticles = [];

  function hashSeed(seed) {
    let h = 0x9e3779b9;
    if (typeof seed === "number" && Number.isFinite(seed)) {
      const intPart = Math.trunc(seed) | 0;
      const fracPart = Math.trunc((seed - intPart) * 0x100000000) | 0;
      h = (h ^ intPart ^ Math.imul(fracPart, 0x85ebca6b)) >>> 0;
    }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  function createRng(seed) {
    let state = hashSeed(seed);
    return function nextRandom() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function sampleNormalPair(rng, maxSigma) {
    const maxR2 = maxSigma * maxSigma;
    for (let attempt = 0; attempt < 16; attempt++) {
      let u1 = rng();
      if (u1 < 1e-12) {
        u1 = 1e-12;
      }
      const u2 = rng();
      const radius = Math.sqrt(-2.0 * Math.log(u1));
      const angle = 2.0 * Math.PI * u2;
      const z0 = radius * Math.cos(angle);
      const z1 = radius * Math.sin(angle);
      if (z0 * z0 + z1 * z1 <= maxR2) {
        return [z0, z1];
      }
    }
    return [0, 0];
  }

  function initialize(seed, width, height) {
    scaleX =
      typeof width === "number" && Number.isFinite(width) && width > 0
        ? width / BASE_WIDTH
        : 1;
    scaleY =
      typeof height === "number" && Number.isFinite(height) && height > 0
        ? height / BASE_HEIGHT
        : 1;

    const rng = createRng(seed);
    const particles = [];
    let id = 0;

    for (let c = 0; c < CLUSTERS.length; c++) {
      const cluster = CLUSTERS[c];
      const rad = (cluster.angleDeg * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);

      for (let i = 0; i < cluster.count; i++) {
        const pair = sampleNormalPair(rng, 3.2);
        const localMajor = pair[0] * cluster.sigmaMajor;
        const localMinor = pair[1] * cluster.sigmaMinor;

        const x0 = cluster.cx + cosA * localMajor - sinA * localMinor;
        const y0 = cluster.cy + sinA * localMajor + cosA * localMinor;

        particles.push({
          id: id++,
          x0: x0,
          y0: y0,
          dx: x0 - CX,
          dy: y0 - CY,
        });
      }
    }

    baseParticles = particles;
    initialized = true;
  }

  function particlesAt(tSeconds) {
    if (!initialized) {
      initialize(0, BASE_WIDTH, BASE_HEIGHT);
    }

    const t =
      typeof tSeconds === "number" && Number.isFinite(tSeconds) ? tSeconds : 0;
    const count = baseParticles.length;
    const result = new Array(count);

    if (t === 0) {
      for (let i = 0; i < count; i++) {
        const p = baseParticles[i];
        result[i] = {
          id: p.id,
          x: p.x0 * scaleX,
          y: p.y0 * scaleY,
        };
      }
      return result;
    }

    const theta = OMEGA * t;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    for (let i = 0; i < count; i++) {
      const p = baseParticles[i];
      const x = CX + cosT * p.dx - sinT * p.dy;
      const y = CY + sinT * p.dx + cosT * p.dy;
      result[i] = {
        id: p.id,
        x: x * scaleX,
        y: y * scaleY,
      };
    }

    return result;
  }

  return {
    initialize: initialize,
    particlesAt: particlesAt,
  };
}

if (typeof globalThis !== "undefined") {
  globalThis.createSimulation = createSimulation;
}
