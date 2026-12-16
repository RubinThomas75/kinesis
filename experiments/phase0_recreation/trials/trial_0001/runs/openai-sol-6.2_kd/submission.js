globalThis.createSimulation = function createSimulation() {
  const cx = 680.534;
  const cy = 311.570;
  const omega = -1.42947;
  const tau = 2 * Math.PI;

  const scale = 1.25;
  const clouds = [
    {
      components: [
        [106, 497, 116, 8.5, 9.0, 0.10],
        [34, 479.5, 102.5, 6.9, 10.0, 0.05],
        [24, 511, 108, 6.0, 9.0, 0.25],
        [11, 498, 131, 5.0, 6.0, 0.00]
      ],
      specks: [
        [482, 59], [478, 70], [485, 71], [494, 77], [477, 78],
        [484, 78], [469, 86], [527, 86], [480, 146], [502, 150],
        [536, 146]
      ]
    },
    {
      components: [
        [67, 372.5, 299, 9.0, 9.0, 0.45],
        [82, 385.9, 314.5, 10.0, 11.0, 0.48],
        [57, 394, 330, 9.0, 13.0, 0.46],
        [27, 399, 349, 8.0, 10.0, 0.24],
        [8, 366, 281, 8.0, 6.0, 0.00]
      ],
      specks: [
        [341, 246], [375, 251], [356, 269], [403, 280], [349, 282],
        [348, 290], [422, 318], [415, 353], [411, 368], [389, 379],
        [404, 381]
      ]
    },
    {
      components: [
        [130, 462.5, 334, 9.5, 9.5, -0.24],
        [102, 477, 326.5, 10.0, 10.0, -0.45],
        [52, 481, 343, 10.8, 8.6, -0.24],
        [33, 446, 348, 8.6, 10.6, -0.26],
        [11, 451, 360, 8.5, 8.5, -0.15]
      ],
      specks: [
        [482, 273], [497, 277], [470, 283], [479, 289], [475, 295],
        [516, 313], [506, 324], [426, 347], [443, 381], [450, 381],
        [465, 370], [507, 311]
      ]
    },
    {
      components: [
        [79, 579, 302.4, 8.0, 8.5, 0.13],
        [32, 573, 295, 8.5, 9.0, 0.30],
        [23, 585, 316, 8.5, 9.0, 0.24]
      ],
      specks: [
        [574, 271], [548, 286], [551, 296], [609, 314],
        [602, 325], [575, 338], [582, 337]
      ]
    },
    {
      components: [
        [48, 729, 264.5, 6.7, 7.5, -0.26],
        [20, 738, 254.5, 5.2, 6.0, -0.28],
        [7, 731, 276, 5.0, 5.5, -0.20]
      ],
      specks: [
        [697, 258], [728, 232], [723, 239], [744, 242],
        [753, 258], [718, 287]
      ]
    }
  ];

  const radialMass = 1 - Math.exp(-0.5 * 2.65 ** 2);
  let initial = [];

  function initialize(seed, width, height) {
    let state = seed >>> 0;
    function random() {
      state = (state + 0x6d2b79f5) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 15), z | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    }

    const points = [];
    for (const { components, specks } of clouds) {
      for (const [count, mx, my, sx, sy, rho] of components) {
        const cross = Math.sqrt(1 - rho * rho);
        for (let i = 0; i < count; i++) {
          const u = (i + random()) / count;
          const radius = Math.sqrt(-2 * Math.log1p(-u * radialMass));
          const angle = tau * random();
          const a = radius * Math.cos(angle);
          const b = radius * Math.sin(angle);
          points.push([
            (mx + sx * a) * scale - cx,
            (my + sy * (rho * a + cross * b)) * scale - cy
          ]);
        }
      }
      for (const [x, y] of specks) {
        points.push([x * scale - cx, y * scale - cy]);
      }
    }
    initial = points;
  }

  function particlesAt(tSeconds) {
    const theta = omega * tSeconds;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    return initial.map(([dx, dy], id) => ({
      id,
      x: cx + cos * dx - sin * dy,
      y: cy + sin * dx + cos * dy
    }));
  }

  return { initialize, particlesAt };
};
