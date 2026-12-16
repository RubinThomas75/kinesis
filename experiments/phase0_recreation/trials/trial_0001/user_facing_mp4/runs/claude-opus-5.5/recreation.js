// Rigid rotation of a five-cluster grain constellation, recreated from clip.mp4.
// Parameters measured from the video: rotation from Kabsch fits on 64 tracked isolated
// grains over all 300 frames; layout from a Gaussian-mixture fit to time-averaged,
// de-rotated grain coverage using an opaque-disk occlusion model.

const OMEGA = -1.429459; // rad/s, negative = counterclockwise on screen (+y down)
const CENTER_X = 680.527;
const CENTER_Y = 311.59;
const N_TOTAL = 1000;
const MAX_MAHALANOBIS = 3.5;

// Grain count, mean and principal-axis standard deviations (major axis angle measured
// from +x toward +y) of each cluster at t = 0.
const CLUSTERS = [
  { n: 312, mx: 585.08, my: 415.86, sdMajor: 21.48, sdMinor: 16.10, angleDeg: 139.9 },
  { n: 249, mx: 483.49, my: 397.37, sdMajor: 29.27, sdMinor: 13.06, angleDeg: 64.2 },
  { n: 190, mx: 619.08, my: 141.57, sdMajor: 17.91, sdMinor: 15.25, angleDeg: 46.8 },
  { n: 151, mx: 724.67, my: 378.11, sdMajor: 16.89, sdMinor: 13.49, angleDeg: 57.6 },
  { n: 98, mx: 911.53, my: 329.03, sdMajor: 14.27, sdMinor: 10.62, angleDeg: 101.8 },
];

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Simulation {
  constructor() {
    this.base = [];
  }

  initialize(seed, width, height) {
    const rand = mulberry32((seed >>> 0) ^ 0x9e3779b9);
    const gauss = () => {
      let u = 0;
      while (u <= 1e-12) u = rand();
      const v = rand();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    this.base = [];
    let id = 0;
    for (const c of CLUSTERS) {
      const a = (c.angleDeg * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (let i = 0; i < c.n && id < N_TOTAL; i++) {
        let u, v;
        do {
          u = gauss();
          v = gauss();
        } while (u * u + v * v > MAX_MAHALANOBIS * MAX_MAHALANOBIS);
        const du = u * c.sdMajor;
        const dv = v * c.sdMinor;
        this.base.push({ id: id++, x: c.mx + du * ca - dv * sa, y: c.my + du * sa + dv * ca });
      }
    }
  }

  particlesAt(tSeconds) {
    const th = OMEGA * tSeconds;
    const c = Math.cos(th);
    const s = Math.sin(th);
    const out = new Array(this.base.length);
    for (let i = 0; i < this.base.length; i++) {
      const p = this.base[i];
      const dx = p.x - CENTER_X;
      const dy = p.y - CENTER_Y;
      out[i] = { id: p.id, x: CENTER_X + c * dx - s * dy, y: CENTER_Y + s * dx + c * dy };
    }
    return out;
  }
}

function createSimulation() {
  return new Simulation();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { Simulation, createSimulation };
}
