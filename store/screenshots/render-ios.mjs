#!/usr/bin/env node
/**
 * Renders App Store frames from the Expo web build (real React Native Web UI).
 * Usage: node store/screenshots/render-ios.mjs
 * Requires: npx expo export --platform web (or running `npx expo start --web`).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '../..');
const out67 = path.join(__dirname, 'ios/6.7-inch');
const out65 = path.join(__dirname, 'ios/6.5-inch');

const CAPTIONS = [
  'Know mood & cycle at a glance',
  'Log periods in seconds',
  'Six moods, one penguin',
  'Partner tips that feel kind',
  'Gentle fertile & period alerts',
  'Insights when you want more',
  'Private journal on your phone',
  'Divi Mood Pro — optional unlock',
];

const DEVICES = [
  { dir: out67, width: 1290, height: 2796, label: '6.7-inch' },
  { dir: out65, width: 1284, height: 2778, label: '6.5-inch' },
];

for (const d of DEVICES) fs.mkdirSync(d.dir, { recursive: true });

async function waitForServer(url, ms = 120000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function runPlaywright(baseUrl) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    for (const device of DEVICES) {
      for (let i = 0; i < CAPTIONS.length; i++) {
        const page = await browser.newPage({
          viewport: { width: device.width, height: device.height },
          deviceScaleFactor: 1,
        });
        await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 120000 });
        await page.waitForTimeout(2500);
        const shotPath = path.join(device.dir, `frame-${i + 1}.png`);
        await page.screenshot({ path: shotPath, fullPage: false });
        const html = `<!DOCTYPE html><html><body style="margin:0;font-family:system-ui,sans-serif;background:#E4EEF8">
<div style="position:relative;width:${device.width}px;height:${device.height}px;overflow:hidden">
<img src="frame-${i + 1}.png" width="${device.width}" height="${device.height}" style="display:block"/>
<div style="position:absolute;left:0;right:0;bottom:0;padding:48px 40px 72px;background:linear-gradient(transparent,rgba(15,23,42,.75));color:#fff">
<p style="margin:0;font-size:52px;font-weight:800;line-height:1.15;text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.35)">${CAPTIONS[i]}</p>
</div></div></body></html>`;
        const framedPath = path.join(device.dir, `frame-${i + 1}-captioned.html`);
        fs.writeFileSync(framedPath, html);
        await page.setContent(html, { waitUntil: 'load' });
        await page.screenshot({ path: path.join(device.dir, `frame-${i + 1}-captioned.png`), fullPage: false });
        await page.close();
        console.log(`Wrote ${device.label} frame ${i + 1}`);
      }
    }
  } finally {
    await browser.close();
  }
}

const distIndex = path.join(root, 'dist/index.html');
let baseUrl = process.env.SCREENSHOT_BASE_URL;
let child;

if (!baseUrl) {
  if (fs.existsSync(distIndex)) {
    baseUrl = `file://${distIndex}`;
  } else {
    console.log('Exporting web bundle…');
    await new Promise((resolve, reject) => {
      const p = spawn('npx', ['expo', 'export', '--platform', 'web'], { cwd: root, stdio: 'inherit', shell: true });
      p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`export exited ${code}`))));
    });
    baseUrl = `file://${distIndex}`;
  }
}

if (baseUrl.startsWith('file://')) {
  console.log('Note: file:// captures may be blank for Expo; set SCREENSHOT_BASE_URL=http://localhost:8081 and run expo start --web for live UI.');
}

if (baseUrl.includes('localhost')) {
  if (!process.env.SCREENSHOT_BASE_URL) {
    child = spawn('npx', ['expo', 'start', '--web', '--port', '8081'], { cwd: root, stdio: 'ignore', detached: true, shell: true });
    child.unref();
    await waitForServer('http://localhost:8081');
    baseUrl = 'http://localhost:8081';
  }
}

await runPlaywright(baseUrl);
if (child) process.kill(-child.pid, 'SIGTERM');
console.log('Done. Captions saved as *-captioned.png under store/screenshots/ios/');