// node tools/probe.mjs set yaw1,yaw2,.. outdir  -> stills of the probe scene (shots.js probe mode)
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const [set, yaws, out, extra = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const y of yaws.split(',')) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${server.address().port}/index.html?render=1&scale=0.4&msaa=0&set=${set}&yaw=${y}&${extra}`);
  await page.waitForFunction(() => window.renderAt && window.ready); await page.evaluate(() => window.ready);
  await page.evaluate(() => window.renderAt(0.1));
  fs.writeFileSync(`${out}/${set}_${y}.png`, await page.screenshot({ type: 'png' })); await page.close(); console.log('ok', y);
}
await browser.close(); server.close();
