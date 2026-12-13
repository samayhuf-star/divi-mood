#!/usr/bin/env node
/** Renders docs/flo-calendar.png and docs/flo-edit-period-dates.png from the demo HTML. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const html = path.join(__dirname, 'flo-ui-demo.html');
const base = `file://${html}`;

async function main() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
  await page.goto(base);
  const cal = page.locator('#calendar-demo');
  await cal.screenshot({ path: path.join(__dirname, 'flo-calendar.png') });
  const edit = page.locator('#edit-demo');
  await edit.screenshot({ path: path.join(__dirname, 'flo-edit-period-dates.png') });
  await browser.close();
  console.log('Wrote docs/flo-calendar.png and docs/flo-edit-period-dates.png');
}

main().catch((e) => { console.error(e); process.exit(1); });