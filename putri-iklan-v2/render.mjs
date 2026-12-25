// Usage:
//   node render.mjs stills 0.5,3,7.2 out_dir      -> PNG stills
//   node render.mjs video out.mp4 [fps] [from] [to] -> frames piped to ffmpeg (no audio)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0);
const port = server.address().port;

// GL=swiftshader forces software WebGL (slow, but works on machines without a usable GPU)
const GL = process.env.GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu'];
const browser = await chromium.launch({ args: [...GL, '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/index.html?render=1${process.env.QS ? '&' + process.env.QS : ''}`);
await page.waitForFunction(() => window.renderAt && window.ready);
await page.evaluate(() => window.ready);
const JPG = process.env.SHOT === 'jpeg';
const shot = () => page.screenshot({ clip: { x: 0, y: 0, width: 1920, height: 1080 }, type: JPG ? 'jpeg' : 'png', ...(JPG ? { quality: 95 } : {}), timeout: 0 });

const [mode, a, b, c, d, e] = process.argv.slice(2);
if (mode === 'stills') {
  fs.mkdirSync(b, { recursive: true });
  for (const t of a.split(',').map(Number)) {
    const t0 = Date.now();
    await page.evaluate(t => window.renderAt(t), t);
    const t1 = Date.now();
    fs.writeFileSync(path.join(b, `t_${t.toFixed(2)}.${JPG ? 'jpg' : 'png'}`), await shot());
    console.log('still', t, 'render', t1 - t0, 'ms', 'screenshot', Date.now() - t1, 'ms');
  }
} else {
  const fps = Number(b || 30), dur = await page.evaluate(() => window.DURATION);
  const from = Number(c || 0), to = Math.min(Number(d || dur), dur);
  const n0 = Math.round(from * fps), n1 = Math.floor(to * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', JPG ? 'mjpeg' : 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', a], { stdio: ['pipe', 'inherit', 'inherit'] });
  const T0 = Date.now();
  for (let n = n0; n < n1; n++) {
    await page.evaluate(t => window.renderAt(t), n / fps);
    const buf = await shot();
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    { // progress bar + ETA on every frame, mirrored to render-progress.json
      const done = n - n0 + 1, total = n1 - n0, ms = (Date.now() - T0) / done, p = done / total;
      const eta = Math.round(ms * (total - done) / 1000), bar = '█'.repeat(Math.round(p * 30)).padEnd(30, '░');
      process.stderr.write(`\r[${bar}] ${(p * 100).toFixed(0).padStart(3)}%  ${done}/${total} frames  ${(ms / 1000).toFixed(1)} s/frame  ETA ${Math.floor(eta / 60)}m${String(eta % 60).padStart(2, '0')}s `);
      fs.writeFileSync(`render-progress${process.env.PART ? '-' + process.env.PART : ''}.json`, JSON.stringify({ percent: +(p * 100).toFixed(1), done, total, secPerFrame: +(ms / 1000).toFixed(2), etaSec: eta, out: a }));
    }
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  process.stderr.write('\n');
}
await browser.close();
server.close();
