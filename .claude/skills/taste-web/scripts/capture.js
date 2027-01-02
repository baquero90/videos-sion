#!/usr/bin/env node
// Phase 1 of SKILL.md for sessions without the Playwright MCP server.
// Usage: node capture.js <url> <output-dir>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

async function main() {
  const [, , rawUrl, outDir] = process.argv;
  if (!rawUrl || !outDir) throw new Error('Usage: node capture.js <url> <output-dir>');
  const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const domain = new URL(url).hostname.replace(/^www\./, '');
  const extractor = fs
    .readFileSync(path.join(__dirname, '..', 'references', 'extract.js'), 'utf8')
    .replace(/;\s*$/, '');
  fs.mkdirSync(outDir, { recursive: true });

  const proxy = process.env.HTTPS_PROXY;
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!response || !response.ok()) {
      throw new Error(`Page did not load: HTTP ${response ? response.status() : 'no response'}`);
    }
    await page.waitForTimeout(3000);

    const shot = (name, options) =>
      page.screenshot({ path: path.join(outDir, `${domain}-${name}.jpeg`), type: 'jpeg', ...options });
    await shot('viewport');
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    if (height <= 5400) {
      await shot('fullpage', { fullPage: true });
    } else {
      for (const [name, fraction] of [['mid', 0.5], ['footer', 1]]) {
        await page.evaluate((f) => window.scrollTo(0, document.documentElement.scrollHeight * f), fraction);
        await page.waitForTimeout(500);
        await shot(name);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    const data = await page.evaluate(`(${extractor})()`);
    data.navLinks = await page.evaluate(() => {
      const skip = /\/(login|logout|signup|sign-in|register|auth|account|checkout|cart|password|reset)\b/i;
      const links = new Map();
      document.querySelectorAll('nav a, header a, [role="navigation"] a').forEach((a) => {
        let target;
        try { target = new URL(a.href); } catch (_) { return; }
        if (target.hostname !== location.hostname || target.pathname === location.pathname) return;
        if (target.pathname === '/' || skip.test(target.pathname)) return;
        links.set(target.origin + target.pathname, (a.textContent || '').trim().slice(0, 40));
      });
      return [...links].slice(0, 6).map(([href, text]) => ({ href, text }));
    });
    fs.writeFileSync(path.join(outDir, `${domain}-dom.json`), JSON.stringify(data, null, 2));
    console.log(fs.readdirSync(outDir).join('\n'));
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
