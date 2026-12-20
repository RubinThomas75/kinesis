import { chromium } from 'playwright-core';
import fs from 'fs';
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('file:///agent/work/bounce.html?manual');
fs.mkdirSync('out', { recursive: true });
const c = await p.$('canvas');
for (let i = 0; i < 480; i++) {
  await p.evaluate(t => window.renderAt(t), i / 60);
  await c.screenshot({ path: `out/${String(i + 1).padStart(3, '0')}.png` });
}
await b.close();
