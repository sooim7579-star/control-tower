// Usage: node shoot.mjs <outDir> <width> <height> <dpr> <native>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, W, H, DPR, native, lang] = process.argv.slice(2);
const w = +W, h = +H, dpr = +DPR;
fs.mkdirSync(outDir, { recursive: true });
const port = 9333 + Math.floor(Math.random() * 500);
const prof = path.join(outDir, '_profile');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
  '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find(t => t.type === 'page')) break; } catch {}
  await sleep(300);
}
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;

const ua = native === 'android'
  ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
  : 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
await send('Page.enable'); await send('Runtime.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.ReactNativeWebView={postMessage:function(){}};' });
await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true });
await send('Emulation.setUserAgentOverride', { userAgent: ua });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.navigate', { url: `https://wannastar.sumandshim.com/?native=${native}&lang=${lang||'ko'}` });
await sleep(7000);
const info = await ev(`JSON.stringify({h:document.documentElement.scrollHeight})`);
console.log(info);
const total = JSON.parse(info).h;
const stops = [];
for (let y = 0; y < total - 50; y += Math.round(h * 0.85)) stops.push(y);
let n = 0;
for (const y of stops) {
  await ev(`window.scrollTo(0, ${y}); true`);
  await sleep(1800);
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const f = path.join(outDir, `raw_${String(++n).padStart(2, '0')}_y${y}.png`);
  fs.writeFileSync(f, Buffer.from(shot.result.data, 'base64'));
  console.log(f);
}
ws.close(); chrome.kill();
