import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: '/tmp/vid', size: { width: 1280, height: 720 } } });
const p = await ctx.newPage();
await p.goto('file:///agent/work/bounce.html');
await p.waitForTimeout(6000);
const path = await p.video().path();
await ctx.close(); await b.close();
console.log(path);
