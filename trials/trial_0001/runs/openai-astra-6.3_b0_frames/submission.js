function createSimulation() {
  const TAU = 2 * Math.PI;
  const OMEGA = 1.430;

  // Working coordinates in the 1024 x 576 reference space.
  const CX = 544.65;
  const CY = 249.20;

  let initial = [];
  let scaleX = 1.25;
  let scaleY = 1.25;

  function makeRandom(seed) {
    let state = (seed | 0) ^ 0x93a7c56d;
    return function () {
      state = (state + 0x6d2b79f5) | 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 15), z | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initialize(seed, width, height) {
    scaleX = width / 1024;
    scaleY = height / 576;
    initial = [];

    const random = makeRandom(seed);

    function add(x, y) {
      initial.push({
        id: initial.length,
        dx: x - CX,
        dy: y - CY
      });
    }

    function cloud(count, x, y, major, minor, angle, cutoff = 2.5) {
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const mass = 1 - Math.exp(-0.5 * cutoff * cutoff);
      const offsets = [];
      let sumX = 0;
      let sumY = 0;

      for (let i = 0; i < count; i++) {
        const q = (i + random()) / count;
        const r = Math.sqrt(-2 * Math.log(1 - mass * q));
        const a = TAU * random();

        const u = major * r * Math.cos(a);
        const v = minor * r * Math.sin(a);
        const dx = ca * u - sa * v;
        const dy = sa * u + ca * v;

        offsets.push([dx, dy]);
        sumX += dx;
        sumY += dy;
      }

      const meanX = sumX / count;
      const meanY = sumY / count;

      for (const [dx, dy] of offsets) {
        add(x + dx - meanX, y + dy - meanY);
      }
    }

    function satellites(points) {
      for (const [x, y] of points) {
        add(
          x + (random() - 0.5) * 0.6,
          y + (random() - 0.5) * 0.6
        );
      }
    }

    // A: upper cluster, 200 particles.
    cloud(106, 502.0, 112.3, 10.6, 8.5, 0.65, 2.35);
    cloud(33, 480.0, 105.7, 7.5, 5.5, 0.48, 2.25);
    cloud(37, 497.0, 127.5, 8.5, 5.3, 0.27, 2.30);

    satellites([
      [482, 59], [478, 69.5], [484, 71.5], [486, 75],
      [494, 75.5], [477, 79], [482, 79.5], [493, 79.5],
      [469, 86], [475, 89.5], [487, 85], [502, 88],
      [505, 84], [510, 86], [514, 83], [527, 86.5],
      [467, 96], [471, 118], [480, 130], [480, 145.5],
      [502, 150.5], [508, 145.5], [536, 146], [520, 122]
    ]);

    // B: elongated lower-left cluster, 240 particles.
    cloud(92, 377.2, 300.7, 15.3, 8.6, 0.76, 2.35);
    cloud(88, 393.0, 322.4, 12.2, 8.7, 1.12, 2.40);
    cloud(40, 397.0, 343.0, 14.2, 9.0, 1.10, 2.35);

    satellites([
      [341, 246.5], [375, 250.5], [356, 269], [370.5, 270.5],
      [375, 272], [403, 280], [347.7, 290], [350, 282],
      [352, 284], [357, 284], [354, 301], [409, 302],
      [411, 311], [419, 335], [414, 357], [410, 370],
      [406, 381], [389, 378], [392, 365], [375, 352]
    ]);

    // C: dense lower-middle cluster, 305 particles.
    cloud(155, 460.6, 341.4, 12.4, 9.2, 0.17, 2.45);
    cloud(66, 471.4, 333.0, 13.4, 9.4, 0.60, 2.40);
    cloud(59, 479.2, 316.5, 12.1, 7.3, 0.25, 2.40);

    satellites([
      [450, 381], [466, 371], [463, 368], [446, 367],
      [434, 360], [431, 356], [423, 332], [432, 339],
      [443, 319], [453, 317.5], [459, 298], [462, 296.5],
      [470, 282.5], [481.8, 274], [497, 277], [482, 287],
      [480, 292], [476, 294], [499, 302], [516.5, 312.5],
      [506.5, 332], [499.5, 349], [496, 354.5], [489, 354],
      [480, 365]
    ]);

    // D: smaller inner-orbit cluster, 155 particles.
    cloud(90, 575.9, 296.9, 11.8, 9.1, 0.68, 2.35);
    cloud(50, 587.3, 309.8, 10.0, 7.7, 1.15, 2.35);

    satellites([
      [546.9, 286.3], [555.3, 306.6], [551, 294.9],
      [554, 300], [574.5, 271], [574.5, 273.8],
      [589, 277], [595, 286.5], [610, 314],
      [604, 322], [582.6, 337.6], [574.8, 336.4],
      [588, 331], [593, 327], [600, 298]
    ]);

    // E: compact far-right cluster, 100 particles.
    cloud(53, 732.9, 258.5, 9.5, 6.6, -1.00, 2.30);
    cloud(32, 725.0, 271.0, 8.0, 6.0, -1.40, 2.25);

    satellites([
      [696.7, 258], [723, 238], [728, 232],
      [740, 243], [746, 242], [747, 246],
      [751, 251], [754, 258], [743, 260],
      [747, 265], [743, 274], [742, 277],
      [736, 283], [718, 287], [713, 257]
    ]);
  }

  function particlesAt(tSeconds) {
    const angle = OMEGA * tSeconds;
    const c = Math.cos(angle);
    const s = Math.sin(angle);

    const output = new Array(initial.length);

    for (let i = 0; i < initial.length; i++) {
      const p = initial[i];

      output[i] = {
        id: p.id,
        x: (CX + c * p.dx + s * p.dy) * scaleX,
        y: (CY - s * p.dx + c * p.dy) * scaleY
      };
    }

    return output;
  }

  return { initialize, particlesAt };
}
