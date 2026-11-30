#!/usr/bin/env node
/**
 * shoot-products.mjs — يلتقط صور شاشة حقيقية للمنتجات المميّزة (featured) من data/products.json.
 * أداة محلية (ليست في CI): تحتاج playwright.
 *   PW_CHROMIUM=/path/to/chrome node scripts/shoot-products.mjs [--all]
 * المخرج: assets/shots/<id>.jpg (1280×800، JPEG مضغوط)
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_MODULE || 'playwright');

const { products } = JSON.parse(readFileSync('data/products.json', 'utf8'));
const all = process.argv.includes('--all');
const targets = products.filter((p) => !p.private && (all || p.featured));

mkdirSync('assets/shots', { recursive: true });
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, colorScheme: 'dark' });

for (const p of targets) {
  const page = await ctx.newPage();
  try {
    await page.goto(p.url, { waitUntil: 'networkidle', timeout: 45000 });
  } catch {
    /* بعض المواقع لا تصل networkidle — نكتفي بما حُمِّل */
  }
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `assets/shots/${p.id}.jpg`, type: 'jpeg', quality: 72 });
  console.log('shot', p.id);
  await page.close();
}
await browser.close();
