// node tools/prof.mjs t0 n QS  -> ms per frame incl. gl.finish (no screenshot)
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const [t0, n, qs = ''] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${server.address().port}/index.html?render=1&${qs}`);
await page.waitForFunction(() => window.renderAt && window.ready); await page.evaluate(() => window.ready);
const r = await page.evaluate(([t0, n]) => { const gl = window.__dbg.renderer.getContext(); const out = []; for (let i = 0; i < n; i++) { const a = performance.now(); window.renderAt(t0 + i / 30); gl.finish(); out.push(Math.round(performance.now() - a)); } return out; }, [+t0, +n]);
console.log(qs, r.join(' ')); await browser.close(); server.close();
