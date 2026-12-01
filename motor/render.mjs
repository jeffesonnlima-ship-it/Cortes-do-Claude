// Renderiza o lance quadro a quadro no Chromium headless e grava JPGs.
// uso: node render.mjs --out frames --w 1080 --h 1920 --fps 30 [--from 0 --to 10] [--only 0,3.5,4.1]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const W = +(args.w || 1080), H = +(args.h || 1920), FPS = +(args.fps || 30);
const out = path.resolve(args.out || 'frames'); fs.mkdirSync(out, { recursive: true });
const from = +(args.from || 0), to = +(args.to || 10);
const DUR = +(args.dur || 10);
const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS); // quadros inteiros: divisões entre processos não perdem quadros
const times = args.only ? args.only.split(',').map(Number) : Array.from({ length: f1 - f0 }, (_, i) => (f0 + i) / FPS);

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/web/${args.page || 'index.html'}?w=${W}&h=${H}&film=${args.film || 'barbados'}`);
await page.waitForFunction('window.READY === true', null, { timeout: 120000 });

const t0 = Date.now();
for (let i = 0; i < times.length; i++) {
  const v = times[i];
  const info = await page.evaluate((v) => window.renderFrame(v), v);
  const data = await page.evaluate(() => (document.getElementById('out') || document.querySelector('canvas')).toDataURL('image/jpeg', 0.94));
  const name = args.only ? `t_${v.toFixed(2)}.jpg` : `f_${String(Math.round((v - 0) * FPS)).padStart(4, '0')}.jpg`;
  fs.writeFileSync(path.join(out, name), Buffer.from(data.split(',')[1], 'base64'));
  if (i % 15 === 0 || args.only) console.log(`${name} v=${v.toFixed(2)} tau=${info.tau.toFixed(2)} ${info.shot} (${((Date.now() - t0) / (i + 1) / 1000).toFixed(2)}s/quadro)`);
}
await browser.close(); server.close();
