// node tools/gpuprof.mjs t QS... -> forced GPU time per frame (toDataURL forces the render)
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const [t0, ...qss] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const qs of qss) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`http://localhost:${server.address().port}/index.html?render=1&${qs}`);
  await page.waitForFunction(() => window.renderAt && window.ready); await page.evaluate(() => window.ready);
  const r = []; for (let i = 0; i < 4; i++) { const a = Date.now(); await page.evaluate(t => { window.renderAt(t); window.__dbg.renderer.getContext().readPixels(0, 0, 1, 1, 0x1908, 0x1401, new Uint8Array(4)); }, +t0 + (process.env.SAME ? 0 : i / 30)); r.push(Date.now() - a); }
  console.log(qs.padEnd(50), r.slice(1).join(' ')); await page.close();
}
await browser.close(); server.close();
