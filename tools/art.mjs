// Draws the site's pictures in a private headless Chrome and saves them.
// usage: node tools/art.mjs name:out.webp:quality [...]   names are in ART in art.js
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'art-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--allow-file-access-from-files', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = b.match(/DevTools listening on (ws:\S+)/); if (m) ok(m[1]); }); setTimeout(() => no(Error('Chrome did not start')), 20000).unref(); });
const tab = (await (await fetch(`http://127.0.0.1:${new URL(ws).port}/json`)).json()).find((t) => t.type === 'page');
const s = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (s.onopen = r));
let id = 0; const wait = new Map();
s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); wait.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); s.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw Error(r.result.exceptionDetails.exception?.description); return r.result.result.value; };
try {
  await send('Page.enable'); await send('Page.navigate', { url: pathToFileURL(join(import.meta.dirname, 'art.html')).href });
  for (let i = 0; i < 100 && !(await run('window.ready===true')); i++) await new Promise((r) => setTimeout(r, 60));
  for (const job of process.argv.slice(2)) {
    const [name, out, q] = job.split(':');
    const type = out.endsWith('.png') ? 'image/png' : out.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
    const n = await run(`draw('${name}','${type}',${q || .85}).then((u) => (window.U = u).length)`);
    let u = ''; for (let i = 0; i < n; i += 1e6) u += await run(`U.slice(${i},${i + 1e6})`);
    const buf = Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'); writeFileSync(out, buf); console.log(name, out, Math.round(buf.length / 1024) + ' KB');
  }
} finally { s.close(); const gone = new Promise((r) => chrome.on('exit', r)); chrome.kill(); await gone; rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
