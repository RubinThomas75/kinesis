import { once } from 'node:events';

const angles = [0.91989,0.89666,0.83168,0.73177,0.60472,0.45926,0.30472,0.14982,0.0039,-0.1265,-0.23517,-0.31891,-0.3756,-0.40481,-0.40854,-0.3889,-0.35006,-0.29587,-0.23064,-0.15962,-0.08727,-0.01806,0.04496,0.09851,0.1406,0.17042,0.18709,0.19163,0.1847,0.16804,0.14442,0.11437,0.08169,0.04798,0.01523,-0.0147,-0.04044,-0.06091,-0.07578,-0.08468,-0.08702,-0.08521,-0.07797,-0.06714,-0.05339,-0.03834,-0.02273,-0.00747,0.00712,0.01929,0.02933,0.03628,0.04088,0.04262,0.04184,0.03878,0.034,0.02774,0.0206,0.01318,0.00609,-0.00052,-0.00663,-0.01125,-0.0149,-0.01697,-0.01782,-0.0177,-0.01635,-0.01437,-0.01149,-0.00836,-0.005,-0.00145,0.00167,0.0046,0.00677,0.00853,0.00968,0.01011,0.01013];

function angleAt(time) {
  const u = time * 10;
  const i = Math.min(Math.floor(u), angles.length - 2);
  const t = u - i;
  const a = angles[i], b = angles[i + 1];
  const m = i ? (b - angles[i - 1]) / 2 : 0;
  const n = i + 2 < angles.length ? (angles[i + 2] - a) / 2 : 0;
  return a + t * (m + t * (3 * (b - a) - 2 * m - n + t * (2 * (a - b) + m + n)));
}

const width = 1280, height = 720;
const cx = 639.5, cy = 143.5;
const background = Buffer.alloc(width * height * 3);
for (let i = 0; i < background.length; i += 3) {
  background[i] = 6; background[i + 1] = 14; background[i + 2] = 21;
}
const clamp = (x) => Math.min(1, Math.max(x, 0));
const lerp = (a, b, t) => a + (b - a) * t;
const rod = [170, 192, 212], ring = [173, 202, 220], inset = [18, 38, 61];
const bright = [98, 198, 250], middle = [81, 170, 236], dark = [37, 111, 202];

function blend(buffer, x, y, color, alpha) {
  const i = 3 * (width * y + x);
  for (let c = 0; c < 3; c++) buffer[i + c] = Math.round(lerp(buffer[i + c], color[c], alpha));
}

for (let frame = 0; frame < 480; frame++) {
  const angle = angleAt(frame / 60);
  const dx = Math.sin(angle), dy = Math.cos(angle);
  const bx = cx + 396.4 * dx, by = cy + 396.4 * dy;
  const buffer = Buffer.from(background);

  for (let y = Math.floor(cy - 5); y <= by + 5; y++) {
    const lineX = cx + ((y - cy) / dy) * dx;
    for (let x = Math.floor(lineX - 6); x <= lineX + 6; x++) {
      const rx = x - cx, ry = y - cy;
      const dist = Math.abs(rx * dy - ry * dx);
      const along = rx * dx + ry * dy;
      if (along >= 0 && along <= 396.4 && dist < 3) blend(buffer, x, y, rod, clamp(2.9 - dist));
    }
  }
  for (let y = Math.floor(cy - 10); y <= cy + 10; y++) {
    for (let x = Math.floor(cx - 10); x <= cx + 10; x++) {
      const dist = Math.hypot(x - cx, y - cy);
      blend(buffer, x, y, ring, clamp(9.2 - dist));
      blend(buffer, x, y, inset, clamp(4.5 - dist));
    }
  }
  for (let y = Math.floor(by - 35); y <= by + 35; y++) {
    for (let x = Math.floor(bx - 35); x <= bx + 35; x++) {
      const rx = x - bx, ry = y - by;
      const coverage = clamp(34.4 - Math.hypot(rx, ry));
      if (!coverage) continue;
      const shade = Math.hypot(rx + 17, ry + 30);
      const color = shade <= 35
        ? bright.map((v, i) => lerp(v, middle[i], shade / 35))
        : middle.map((v, i) => lerp(v, dark[i], clamp((shade - 35) / 33)));
      blend(buffer, x, y, color, coverage);
    }
  }
  if (!process.stdout.write(buffer)) await once(process.stdout, 'drain');
}
