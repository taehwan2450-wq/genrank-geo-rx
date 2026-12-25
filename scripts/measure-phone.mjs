#!/usr/bin/env node
/**
 * 모바일·데스크톱 실측 스크립트 (docs/phone.md 의 표와 docs/screenshots/v4-*.png 를 만든다).
 *
 *   BASE=https://genrank-geo-rx.vercel.app \
 *   PLAYWRIGHT_MODULE=/workspace/.tools/pw/node_modules/playwright/index.mjs \
 *   OUT=docs/screenshots node scripts/measure-phone.mjs
 *
 * 측정 항목: 폭별 가로 오버플로(scrollWidth - innerWidth) · 글꼴 크기 · 터치 타깃 높이 ·
 * 첫 화면(above the fold) 노출 좌표 · 콘솔 에러 수 · 상태별(빈 검색/비교함/공유 카드/오류/빈 응답/스켈레톤) 캡처.
 * 실패·빈 응답·스켈레톤 상태 캡처는 로컬 모의 GenRank API 서버로 빌드한 화면에서 같은 스크립트의 phase 로 찍는다.
 */
import fs from 'node:fs';

const BASE = process.env.BASE || 'https://genrank-geo-rx.vercel.app';
const OUT = process.env.OUT || 'docs/screenshots';
const WORK = process.env.WORK || '/tmp/door-check-measure';
const PW = process.env.PLAYWRIGHT_MODULE || 'playwright';
const { chromium } = await import(PW);
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

const browser = await chromium.launch();
const report = { base: BASE, capturedAt: new Date().toISOString(), widths: [], foldMobile: {}, foldDesktop: {}, consoleErrors: [], pages: {} };

async function measure(page) {
  return page.evaluate(() => {
    const over = document.documentElement.scrollWidth - window.innerWidth;
    const q = (sel) => document.querySelector(sel);
    const box = (sel) => {
      const el = q(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) };
    };
    const btns = [...document.querySelectorAll('.dc button, .dc input[type="search"], .dc input[type="number"], .dc .chip, .dc label.chk')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden';
    });
    const heights = btns.map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10);
    const h1 = q('h1');
    const lead = q('.lead');
    const body = q('.dc');
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      overflowPx: over,
      h1FontPx: h1 ? parseFloat(getComputedStyle(h1).fontSize) : null,
      leadFontPx: lead ? parseFloat(getComputedStyle(lead).fontSize) : null,
      bodyFontPx: body ? parseFloat(getComputedStyle(body).fontSize) : null,
      lineHeight: body ? getComputedStyle(body).lineHeight : null,
      wrapMaxWidth: q('.wrap') ? getComputedStyle(q('.wrap')).maxWidth : null,
      wrapPadX: q('.wrap') ? getComputedStyle(q('.wrap')).paddingLeft : null,
      controls: btns.length,
      minControlHeight: Math.min(...heights),
      smallControls: btns.filter((el) => el.getBoundingClientRect().height < 43.5).length,
      h1: box('h1'),
      plan: box('#plan'),
      verdict: box('#verdict'),
      aiLine: box('[data-testid="verdict-ai-stat"]'),
      cta: box('#share-card'),
      live: box('[data-testid="live-card"]'),
      liveH2: box('[data-testid="live-card"] h2'),
    };
  });
}

// 1) 모바일 390×844
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true });
const mp = await mctx.newPage();
const merrs = [];
mp.on('console', (m) => { if (m.type() === 'error') merrs.push(m.text()); });
mp.on('pageerror', (e) => merrs.push('pageerror: ' + e.message));
await mp.goto(BASE + '/', { waitUntil: 'networkidle' });
await mp.waitForTimeout(600);
report.foldMobile = await measure(mp);
await mp.screenshot({ path: `${OUT}/v4-mobile-390-home.png` });
await mp.screenshot({ path: `${OUT}/v4-mobile-390-home-full.png`, fullPage: true });
await mp.fill('#item-search', '없는제품');
await mp.waitForTimeout(200);
await mp.locator('[data-testid="search-empty"]').scrollIntoViewIfNeeded();
await mp.waitForTimeout(150);
await mp.screenshot({ path: `${OUT}/v4-mobile-390-search-empty.png` });
await mp.click('#search-clear-2');
await mp.close();

// 2) 폭별 실측
const wctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const wp = await wctx.newPage();
await wp.goto(BASE + '/', { waitUntil: 'networkidle' });
await wp.waitForTimeout(500);
for (const [w, h] of [[320, 720], [360, 780], [390, 844], [414, 896], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) {
  await wp.setViewportSize({ width: w, height: h });
  await wp.waitForTimeout(200);
  report.widths.push(await measure(wp));
}
await wctx.close();

// 3) 비교함 · 공유 카드 (390)
const bctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const bp = await bctx.newPage();
await bp.goto(BASE + '/', { waitUntil: 'networkidle' });
await bp.waitForTimeout(400);
await bp.click('#items button[data-i="washer"]');
await bp.click('#basket-add');
await bp.click('#items button[data-i="fridge"]');
await bp.click('#basket-add');
await bp.click('#items-more');
await bp.click('#items button[data-i="tv"]');
await bp.click('#basket-add');
await bp.waitForTimeout(200);
await bp.locator('[data-testid="basket-section"]').scrollIntoViewIfNeeded();
await bp.waitForTimeout(200);
await bp.screenshot({ path: `${OUT}/v4-mobile-390-basket.png` });
await bp.click('[data-testid="basket-select-fridge"]');
await bp.waitForTimeout(150);
await bp.click('#share-card');
await bp.waitForSelector('[data-testid="share-card-preview"]', { timeout: 6000 });
await bp.waitForTimeout(400);
await bp.screenshot({ path: `${OUT}/v4-mobile-390-card-modal.png` });
const [dl] = await Promise.all([bp.waitForEvent('download', { timeout: 8000 }), bp.click('#card-download')]);
await dl.saveAs(`${OUT}/v4-share-card-mobile.png`);
await bp.click('#card-close');
await bctx.close();
report.consoleErrors.push(...merrs);

// 4) 데스크톱 1440×900
const dctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const dp = await dctx.newPage();
const derrs = [];
dp.on('console', (m) => { if (m.type() === 'error') derrs.push(m.text()); });
dp.on('pageerror', (e) => derrs.push('pageerror: ' + e.message));
await dp.goto(BASE + '/', { waitUntil: 'networkidle' });
await dp.waitForTimeout(600);
report.foldDesktop = await measure(dp);
await dp.screenshot({ path: `${OUT}/v4-desktop-1440-home.png` });
await dp.screenshot({ path: `${OUT}/v4-desktop-1440-home-full.png`, fullPage: true });
await dp.click('#items button[data-i="fridge"]');
await dp.click('#basket-add');
await dp.click('#items-more');
await dp.click('#items button[data-i="tv"]');
await dp.click('#basket-add');
await dp.click('#items button[data-i="washer"]');
await dp.click('#basket-add');
await dp.waitForTimeout(200);
await dp.locator('[data-testid="basket-section"]').scrollIntoViewIfNeeded();
await dp.waitForTimeout(200);
await dp.screenshot({ path: `${OUT}/v4-desktop-1440-basket.png` });
await dp.click('#share-card');
await dp.waitForSelector('[data-testid="share-card-preview"]', { timeout: 6000 });
await dp.waitForTimeout(400);
await dp.screenshot({ path: `${OUT}/v4-desktop-1440-card-modal.png` });
await dp.click('#card-close');
await dctx.close();
report.consoleErrors.push(...derrs);

// 5) 하위 페이지
const pctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const pp = await pctx.newPage();
const perrs = [];
pp.on('console', (m) => { if (m.type() === 'error') perrs.push(m.text()); });
pp.on('pageerror', (e) => perrs.push('pageerror: ' + e.message));
for (const [path, name] of [
  ['/p/lg-b182w13', 'product'],
  ['/category/products-home-appliances-major', 'category'],
  ['/q/home-appliances-major-best-washing-machine', 'question'],
  ['/audit', 'audit'],
]) {
  await pp.goto(BASE + path, { waitUntil: 'networkidle' });
  await pp.waitForTimeout(300);
  report.pages[name] = await pp.evaluate(() => ({
    title: document.title,
    over: document.documentElement.scrollWidth - window.innerWidth,
    h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 60),
  }));
  if (name === 'product') await pp.screenshot({ path: `${OUT}/v4-mobile-390-product.png` });
  if (name === 'audit') await pp.screenshot({ path: `${OUT}/v4-mobile-390-audit.png` });
}
report.consoleErrors.push(...perrs);
await pctx.close();

await browser.close();
report.consoleErrorsTotal = report.consoleErrors.length;
fs.writeFileSync(`${WORK}/prod-measure.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ capturedAt: report.capturedAt, widths: report.widths.map((w) => ({ w: w.innerWidth, over: w.overflowPx, h1: w.h1FontPx, minCtl: w.minControlHeight, small: w.smallControls })), foldMobile: report.foldMobile, foldDesktop: report.foldDesktop, consoleErrors: report.consoleErrors.length }, null, 2));
