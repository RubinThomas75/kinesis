function createSimulation() {
  const referenceWidth = 1280;
  const referenceHeight = 720;
  const pivotX = 697.1;
  const pivotY = 319.5;
  const angularSpeed = 1.43;

  const clusters = [
    [260, 494.0, 405.0, 31.0, 12.4,  64],
    [300, 595.6, 425.9, 23.4, 16.8, -51],
    [145, 741.6, 388.2, 17.5, 13.2,  53],
    [200, 633.0, 144.3, 20.7, 14.6,  55],
    [ 95, 935.4, 335.9, 13.4,  9.7, -63]
  ];

  let scaleX = 1;
  let scaleY = 1;
  let rest = [];

  function initialize(seed, width, height) {
    scaleX = width / referenceWidth;
    scaleY = height / referenceHeight;
    rest = [];

    let state = seed >>> 0;
    function random() {
      state = (state + 0x6d2b79f5) >>> 0;
      let z = state;
      z = Math.imul(z ^ (z >>> 15), z | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    }

    for (const [count, cx, cy, major, minor, degrees] of clusters) {
      const grain = [];
      let sumU = 0;
      let sumV = 0;

      for (let i = 0; i < count; i++) {
        const radius = Math.sqrt(-2 * Math.log(1 - random()));
        const angle = 2 * Math.PI * random();
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        grain.push([u, v]);
        sumU += u;
        sumV += v;
      }

      const meanU = sumU / count;
      const meanV = sumV / count;
      let uu = 0;
      let uv = 0;
      let vv = 0;
      for (const [u, v] of grain) {
        const a = u - meanU;
        const b = v - meanV;
        uu += a * a;
        uv += a * b;
        vv += b * b;
      }
      const slope = uv / uu;
      const gainU = major / Math.sqrt(uu / count);
      const gainV = minor / Math.sqrt((vv - slope * uv) / count);
      const angle = degrees * Math.PI / 180;
      const c = Math.cos(angle);
      const s = Math.sin(angle);

      for (const [u, v] of grain) {
        const a = (u - meanU) * gainU;
        const b = (v - meanV - slope * (u - meanU)) * gainV;
        rest.push([
          cx - pivotX + c * a - s * b,
          cy - pivotY + s * a + c * b
        ]);
      }
    }
  }

  function particlesAt(tSeconds) {
    const angle = angularSpeed * tSeconds;
    const c = Math.cos(angle);
    const s = Math.sin(angle);

    return rest.map(([dx, dy], id) => ({
      id,
      x: (pivotX + c * dx + s * dy) * scaleX,
      y: (pivotY - s * dx + c * dy) * scaleY
    }));
  }

  return { initialize, particlesAt };
}

globalThis.createSimulation = createSimulation;
