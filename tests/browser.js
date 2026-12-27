// Opens the app in a real browser. Run: node tests/browser.js   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'text/plain' }); r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const base = `http://localhost:${server.address().port}/`, browser = await chromium.launch(), bad = [];
  const page = async (ctx, before) => {
    const p = await ctx.newPage(); p.on('pageerror', e => bad.push(e.message)); p.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) bad.push('asks another site: ' + r.url()); });
    if (before) await p.addInitScript(before); await p.goto(base); return p;
  };
  let ctx = await browser.newContext({ viewport: { width: 390, height: 800 } }), p = await page(ctx);
  for (const l of await p.$$eval('#lang option', o => o.map(x => x.value))) {
    await p.selectOption('#lang', l); const text = await p.innerText('body');
    assert(text.length > 100 && !/undefined|NaN/.test(text), 'broken text in ' + l);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l + ' is wider than a phone');
  }
  // the app registers its worker only on https, so the test does it here
  await p.evaluate(() => navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => 1)); await p.waitForFunction(() => navigator.serviceWorker.controller);
  await new Promise(ok => { server.close(ok); server.closeAllConnections(); });
  await p.reload(); assert((await p.innerText('body')).length > 100, 'does not open offline'); await ctx.close();
  await new Promise(ok => server.listen(new URL(base).port, ok));

  // A ledger that can't be read stays exactly as it was, also after changing the language
  ctx = await browser.newContext({ viewport: { width: 390, height: 800 } }); p = await page(ctx, () => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage['amanah.v1'] = '{"app":"amanah","entries":[{'; } });
  await p.waitForSelector('[data-a=rawcopy]'); await p.selectOption('#lang', 'en'); await p.reload(); await p.waitForSelector('[data-a=rawcopy]');
  assert.equal(await p.evaluate(() => localStorage['amanah.v1']), '{"app":"amanah","entries":[{'); await ctx.close();

  assert.deepEqual(bad, []); await browser.close(); server.close(); server.closeAllConnections(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
