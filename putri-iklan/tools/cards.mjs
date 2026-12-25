import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0].split('#')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const [posesFile, out] = process.argv.slice(2);
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 2000, height: 2200 } });
page.on('pageerror', e => console.log('[pageerror]', e.message)); page.on('console', m => console.log('[c]', m.text()));
await page.goto(`http://localhost:${server.address().port}/cards.html#` + encodeURIComponent(fs.readFileSync(posesFile, 'utf8')));
await page.waitForFunction(() => window.done); await page.screenshot({ path: out }); await browser.close(); server.close();
