const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('file://' + __dirname + '/bounce.html?manual');
  require('fs').mkdirSync('mine', { recursive: true });
  for (let i = 0; i < 480; i++) {
    await p.evaluate(t => renderAt(t), i / 60);
    await p.locator('canvas').screenshot({ path: `mine/${String(i + 1).padStart(4, '0')}.png` });
  }
  await b.close();
})();
