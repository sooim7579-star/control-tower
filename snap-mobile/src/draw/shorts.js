/* 영상 → 쇼츠(하이라이트·분할 화면): 웹(snap/shorts.js)과 같은 장면 구성·글자·자막을 기기 안에서 그려 MP4로.
   AI 분석에는 소리(16kHz AAC)와 작은 장면 몇 장만 서버로 보냄. 원본 소리는 다시 압축하지 않고 그대로 붙임. */
import { Platform } from 'react-native';
import { File, Directory, Paths } from 'expo-file-system';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { Skia } from '@shopify/react-native-skia';
import { CanvasEl, ImageEl, fakeDocument } from './canvas2d';
import { makeDraw } from '../gen/webdraw';
import { jpegB64, writeBytes, fontsReady } from './engine';
import { CFG } from '../config';
import { T, LANG, FB, FD, FDW, SERIFK } from '../i18n';

const ENC = () => require('../../modules/ws-video-encoder').default;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (u) => decodeURI(String(u).replace(/^file:\/\//, ''));
let seq = 0;
function dirOf(name) {
  const d = new Directory(Paths.cache, 'ws', name);
  try { if (d.exists) d.delete(); } catch (e) {}
  d.create({ intermediates: true });
  return d;
}
let W = null;
const tools = () => W || (W = makeDraw({ document: fakeDocument, CFG, T, LANG, FB, FD, FDW, media: [], result: null }));

export const MAXDUR = 1800, CPM = 600, DUO_MAX = 90;
export const costOf = (d) => Math.max(1, Math.ceil((d || 0) / CPM));

/* ---------- 영상 열기·장면 꺼내기 (앱 안 모듈: 정확한 시간의 장면을 JPEG로) ---------- */
async function skFile(path) {
  const d = await Skia.Data.fromURI('file://' + path);
  const im = Skia.Image.MakeImageFromEncoded(d);
  return im ? new ImageEl(im) : null;
}
class Src {
  constructor(m, maxSide) { this.m = m; this.maxSide = maxSide; this.id = 0; this.cache = new Map(); this.last = null; this.dir = dirOf('vf' + (++seq)); }
  async open() { this.id = await ENC().vopen(strip(this.m.uri), this.maxSide); return this; }
  /* 시간 목록(오름차순) → 그림 목록 */
  async at(times) {
    const paths = await ENC().vframes(this.id, times, strip(this.dir.uri));
    const out = [];
    for (const p of paths) {
      if (!p) { out.push(this.last); continue; }
      let im = this.cache.get(p);
      if (!im) { im = await skFile(p); this.cache.set(p, im); }
      if (im) this.last = im;
      out.push(im || this.last);
    }
    // 마지막 장면만 남기고 지움(다음 묶음에서 이어 쓸 수 있게)
    const keep = paths.length ? paths[paths.length - 1] : null;
    for (const k of Array.from(this.cache.keys())) if (k !== keep) { this.cache.delete(k); try { new File('file://' + k).delete(); } catch (e) {} }
    return out;
  }
  async close() { try { await ENC().vclose(this.id); } catch (e) {} try { this.dir.delete(); } catch (e) {} this.cache.clear(); }
}
export async function openVideo(asset) {
  const inf = await ENC().vinfo(strip(asset.uri));
  const m = { uri: asset.uri, name: asset.fileName || 'video', dur: +inf.dur || 0, dw: inf.w, dh: inf.h, audio: !!inf.audio, thumb: '' };
  if (!m.dw || !m.dh || !m.dur) throw new Error('open');
  try {
    const s = await new Src(m, 360).open();
    const ims = await s.at([Math.min(1, m.dur / 2)]);
    if (ims[0]) m.thumb = 'data:image/jpeg;base64,' + jpegB64(ims[0], 360, 0.8);
    await s.close();
  } catch (e) {}
  return m;
}
export const sideOf = (a, b) => { const r = (q) => (q ? q.dw / q.dh : 16 / 9); return (r(a) + r(b)) / 2 < 1; };

/* AI용 장면 몇 장(384px JPEG) */
export async function frames(m, n, maxT, tag) {
  maxT = maxT || m.dur;
  const times = [];
  for (let i = 0; i < n; i++) times.push(+(maxT * (i + 0.5) / n).toFixed(2));
  const s = await new Src(m, 384).open();
  const out = [];
  try {
    for (const t of times) {
      const ims = await s.at([t]);
      const b = ims[0] ? jpegB64(ims[0], 384, 0.6) : null;
      if (b) { const o = { t: +t.toFixed(1), img: 'data:image/jpeg;base64,' + b }; if (tag) o.src = tag; out.push(o); }
    }
  } finally { await s.close(); }
  return out;
}
/* 소리 → 16kHz 한 채널 AAC(base64). 소리가 없으면 '' */
export async function audioB64(m, maxT) {
  if (m.audio === false) return '';
  try {
    const d = dirOf('aud' + (++seq)), out = new File(d, 'a.aac');
    await ENC().audioAac({ src: strip(m.uri), output: strip(out.uri), maxSec: maxT || 0 });
    if (!out.exists || out.size < 200) return '';
    const b = await readAsStringAsync(out.uri, { encoding: EncodingType.Base64 });
    try { d.delete(); } catch (e) {}
    return b.length < 14e6 ? b : '';
  } catch (e) { return ''; }
}

/* ---------- 한 장면 그리기 (웹 compose 그대로) ---------- */
const FW = FB, FDISP = FB, FDWS = '900 ', SERIF = SERIFK;
function subAt(c, ta) { const s = c.subs || []; for (let i = 0; i < s.length; i++) if (ta >= s[i].s && ta < s[i].e) return s[i]; return null; }
function lines2(x, txt, maxW, max) { const w = tools().bwrap(x, txt, maxW); if (w.length <= max) return w; return tools().wrap(x, txt, maxW).slice(0, max); }
function fitFont(x, txt, font, size, min, maxW, max) { for (let s = size; s >= min; s -= 4) { x.font = font.replace('{s}', s); const l = lines2(x, txt, maxW, 99); if (l.length <= max) return { s, l }; } x.font = font.replace('{s}', min); return { s: min, l: lines2(x, txt, maxW, max) }; }
function richLine(x, l, cx, y, hl, col, hc, stroke) {
  const w = x.measureText(l).width; let X = cx - w / 2; const i = hl ? l.indexOf(hl) : -1;
  const parts = i >= 0 ? [[l.slice(0, i), col], [hl, hc], [l.slice(i + hl.length), col]] : [[l, col]];
  x.textAlign = 'left';
  parts.forEach((p) => { if (!p[0]) return; if (stroke) { x.lineWidth = stroke; x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineJoin = 'round'; x.strokeText(p[0], X, y); } x.fillStyle = p[1]; x.fillText(p[0], X, y); X += x.measureText(p[0]).width; });
}
function drawAt(x, fr, X, Y, w, h) { x.drawImage(fr, X, Y, w, h); }
function panel(x, fr, m, X, Y, w, h, fx, fy) {
  const dw = m.dw, dh = m.dh; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip();
  const s2 = Math.max(w / dw, h / dh), cw2 = dw * s2, ch2 = dh * s2, f = fx == null ? 0.5 : fx, g = fy == null ? (dh > dw ? 0.4 : 0.5) : fy;
  drawAt(x, fr, Math.min(X, Math.max(X + w - cw2, X + w / 2 - f * cw2)), Math.min(Y, Math.max(Y + h - ch2, Y + h / 2 - g * ch2)), cw2, ch2);
  x.restore();
}
function label(x, txt, X, Y, gold) { if (!txt) return; x.font = '800 34px "' + FW + '"'; const w = x.measureText(txt).width + 40; x.fillStyle = gold ? 'rgba(243,220,163,.96)' : 'rgba(10,9,16,.72)'; tools().rr(x, X, Y, w, 58, 14); x.fill(); x.fillStyle = gold ? '#2a2112' : '#fff'; x.textAlign = 'left'; x.fillText(txt, X + 20, Y + 41); }
function spacing(x, v) { try { x.letterSpacing = v; } catch (e) {} }
export function compose(x, F, ta, c, Wd, Ht, lay, still, sub) {
  const fr = F[0].fr, m = F[0].m, tr = ta - c.s, kw = c.hl || '';
  x.fillStyle = '#0d0c12'; x.fillRect(0, 0, Wd, Ht);
  if (lay === 'duo' && sideOf(F[0].m, F[1] && F[1].m)) {
    const g1 = x.createLinearGradient(0, 0, 0, Ht); g1.addColorStop(0, '#17142a'); g1.addColorStop(1, '#0b0a10'); x.fillStyle = g1; x.fillRect(0, 0, Wd, Ht);
    const PW = Math.floor((Wd - 6) / 2), qa = F[0].m.dw / F[0].m.dh, qb = F[1] && F[1].m ? F[1].m.dw / F[1].m.dh : qa, Y0 = Math.round(Ht * 0.2), PH2 = Math.round(Ht * 0.935) - Y0, X2 = PW + 6;
    const tt2 = (c.hook || c.title || '').replace(/#\S+/g, '').trim(), kk2 = (c.kicker || '').toUpperCase(); let ty3 = Y0 - 60;
    if (tt2) { const f3 = fitFont(x, tt2, FDWS + '{s}px "' + FDISP + '"', 80, 56, Wd * 0.88, 2), l3 = Math.round(f3.s * 1.22); ty3 = Y0 - 60 - (f3.l.length - 1) * l3; f3.l.forEach((l, i) => richLine(x, l, Wd / 2, ty3 + i * l3, kw, '#ffffff', '#FFE135', 0)); }
    if (kk2) { x.fillStyle = '#c8a35a'; x.font = '700 30px "' + FW + '"'; x.textAlign = 'center'; spacing(x, '4px'); x.fillText(kk2, Wd / 2, ty3 - 100); spacing(x, '0px'); }
    if (F[0].fr) panel(x, F[0].fr, F[0].m, 0, Y0, PW, PH2, c.fx, c.fy);
    if (F[1] && F[1].fr) panel(x, F[1].fr, F[1].m, X2, Y0, Wd - X2, PH2, c.fx2, c.fy2);
    let lb2 = c.labels || []; const mk3 = (c.marks || []).filter((q) => q.s <= ta + 1e-3).pop(); if (mk3) lb2 = [mk3.a || lb2[0], mk3.b || lb2[1]];
    label(x, lb2[0], 22, Y0 + 22, false); label(x, lb2[1], X2 + 22, Y0 + 22, true);
    const gb = x.createLinearGradient(0, Y0 + PH2 * 0.62, 0, Y0 + PH2); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = gb; x.fillRect(0, Y0 + PH2 * 0.62, Wd, PH2 * 0.38 + 1);
    if (sub !== 'off') drawSub(x, c, ta, Wd, Y0 + PH2 - Math.round(Ht * 0.1), still, 1, sub);
  } else if (lay === 'duo') {
    const g0 = x.createLinearGradient(0, 0, 0, Ht); g0.addColorStop(0, '#17142a'); g0.addColorStop(1, '#0b0a10'); x.fillStyle = g0; x.fillRect(0, 0, Wd, Ht);
    const arA = F[0].m ? F[0].m.dw / F[0].m.dh : 16 / 9, arB = F[1] && F[1].m ? F[1].m.dw / F[1].m.dh : arA, PH = Math.round(Ht * 0.38), Y1 = Math.round(Math.min(Ht * 0.935 - 2 * PH - 6, Math.max(Ht * 0.16, (Ht - 2 * PH - 6) / 2 + Ht * 0.03))), Y2 = Y1 + PH + 6;
    const kk = (c.kicker || '').toUpperCase(), tt = (c.hook || c.title || '').replace(/#\S+/g, '').trim(); let ty = Y1 - 48;
    if (tt) { const ft = fitFont(x, tt, FDWS + '{s}px "' + FDISP + '"', 80, 56, Wd * 0.88, 2), lh = Math.round(ft.s * 1.22); ty = Y1 - 48 - (ft.l.length - 1) * lh; ft.l.forEach((l, i) => richLine(x, l, Wd / 2, ty + i * lh, kw, '#ffffff', '#FFE135', 0)); }
    if (kk) { x.fillStyle = '#c8a35a'; x.font = '700 30px "' + FW + '"'; x.textAlign = 'center'; spacing(x, '4px'); x.fillText(kk, Wd / 2, ty - 100); spacing(x, '0px'); }
    if (F[0].fr) panel(x, F[0].fr, F[0].m, 0, Y1, Wd, PH, c.fx, c.fy);
    if (F[1] && F[1].fr) panel(x, F[1].fr, F[1].m, 0, Y2, Wd, PH, c.fx2, c.fy2);
    let lb = c.labels || []; const mk2 = (c.marks || []).filter((q) => q.s <= ta + 1e-3).pop(); if (mk2) lb = [mk2.a || lb[0], mk2.b || lb[1]];
    label(x, lb[0], 28, Y1 + 28, false); label(x, lb[1], 28, Y2 + 28, true);
    if (sub !== 'off') drawSub(x, c, ta, Wd, Y2 - 3, still, 0.86, sub);
  } else if (lay === 'full') {
    panel(x, fr, m, 0, 0, Wd, Ht, c.fx);
    const g = x.createLinearGradient(0, Ht * 0.55, 0, Ht); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = g; x.fillRect(0, 0, Wd, Ht);
    const hk = (c.hook || c.title || '').replace(/#\S+/g, '').trim(), a = still ? 1 : Math.max(0, Math.min(1, (3.2 - tr) / 0.4));
    if (hk && a > 0) {
      x.save(); x.globalAlpha = a;
      const fh = fitFont(x, hk, FDWS + '{s}px "' + FDISP + '"', 80, 56, Wd * 0.8, 2), L = fh.l, lh2 = Math.round(fh.s * 1.25), y0 = Ht * 0.17;
      L.forEach((l, i) => { const lw = x.measureText(l).width; x.fillStyle = 'rgba(255,255,255,.96)'; tools().rr(x, Wd / 2 - lw / 2 - 28, y0 + i * (lh2 + 12) - lh2 * 0.8, lw + 56, lh2 + 10, 18); x.fill(); });
      L.forEach((l, i) => richLine(x, l, Wd / 2, y0 + i * (lh2 + 12), kw, '#15122b', '#d9480f', 0));
      x.restore();
    }
    if (sub !== 'off') drawSub(x, c, ta, Wd, Ht * 0.70, still, 1, sub);
  } else {
    const g2 = x.createLinearGradient(0, 0, 0, Ht); g2.addColorStop(0, '#1b1830'); g2.addColorStop(1, '#0b0a10'); x.fillStyle = g2; x.fillRect(0, 0, Wd, Ht);
    let vw = Wd, vh = Math.round(vw * m.dh / m.dw); if (vh > Ht * 0.5) { vh = Math.round(Ht * 0.5); vw = Math.round(vh * m.dw / m.dh); }
    const vx = (Wd - vw) / 2, vy = Math.round((Ht - vh) / 2 - Ht * 0.02);
    if (fr) drawAt(x, fr, vx, vy, vw, vh);
    const t2 = (c.hook || c.title || '').replace(/#\S+/g, '').trim();
    if (t2) { const f2 = fitFont(x, t2, FDWS + '{s}px "' + FDISP + '"', 96, 64, Wd * 0.88, 2), l2 = Math.round(f2.s * 1.2), cy = vy / 2 + Ht * 0.03, ty2 = cy - (f2.l.length - 1) * l2 / 2 + f2.s * 0.35; f2.l.forEach((l, i) => richLine(x, l, Wd / 2, ty2 + i * l2, kw, '#ffffff', '#FFE135', 0)); }
    if (sub !== 'off') drawSub(x, c, ta, Wd, vy + vh + Math.round(Ht * 0.085), still, 1, sub);
  }
  if (CFG.MARK !== false && CFG.MARK_TEXT) { x.font = '500 26px "' + FW + '"'; x.fillStyle = 'rgba(255,255,255,.5)'; x.textAlign = 'center'; x.fillText(CFG.MARK_TEXT, Wd / 2, Ht - 56); x.textAlign = 'left'; }
}
function drawSub(x, c, ta, Wd, cy, still, k, sty) {
  let s = subAt(c, ta); if (!s && still) s = (c.subs || [])[0]; if (!s) return;
  const age = still ? 1 : Math.min(1, (ta - s.s) / 0.12), sc = (0.9 + 0.1 * age) * (k || 1);
  x.save(); x.translate(Wd / 2, cy); x.scale(sc, sc);
  x.font = sty === 'serif' ? '700 70px "' + SERIF + '"' : '900 76px "' + FW + '"';
  const L = lines2(x, s.t, Wd * 0.84 / (k || 1), 2), lh = sty === 'serif' ? 90 : 94, y0 = -(L.length - 1) * lh / 2 + lh * 0.32;
  if (sty === 'box') { L.forEach((l, i) => { const lw = x.measureText(l).width; x.fillStyle = 'rgba(12,11,18,.8)'; tools().rr(x, -lw / 2 - 26, y0 + i * lh - lh * 0.74, lw + 52, lh, 16); x.fill(); }); L.forEach((l, i) => richLine(x, l, 0, y0 + i * lh, s.k, '#fff', '#FFE135', 0)); }
  else if (sty === 'serif') { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 24; x.textAlign = 'left'; L.forEach((l, i) => { x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineJoin = 'round'; x.strokeText(l, -x.measureText(l).width / 2, y0 + i * lh); }); L.forEach((l, i) => richLine(x, l, 0, y0 + i * lh, s.k, '#fff', '#F3DCA3', 0)); }
  else L.forEach((l, i) => richLine(x, l, 0, y0 + i * lh, s.k, '#fff', '#FFE135', 16));
  x.restore();
}

/* ---------- 한 편 만들기 ---------- */
const OW = 1080, OH = 1920, FPS = 30, BATCH = 10;
const sideMax = (job, i) => (job.lay === 'full' ? 1920 : job.lay === 'title' ? 1280 : 1280);
/* 첫 장면 미리보기 (JPEG 파일) */
export async function poster(job) {
  await fontsReady();
  const S = [];
  try {
    for (let i = 0; i < job.srcs.length; i++) S.push(await new Src(job.srcs[i].m, 720).open());
    const F = [];
    for (let i = 0; i < S.length; i++) F.push({ fr: (await S[i].at([job.srcs[i].s + 0.5]))[0], m: job.srcs[i].m });
    const cv = new CanvasEl(OW, OH);
    compose(cv.getContext('2d'), F, job.c.s + 0.5, job.c, OW, OH, job.lay, true, job.sub);
    const sm = new CanvasEl(360, 640); sm.getContext('2d').drawImage(cv, 0, 0, 360, 640);
    const uri = writeBytes(dirOf('poster' + (++seq)), 'p.jpg', sm.encode('jpg', 85));
    cv.dispose(); sm.dispose();
    return uri;
  } finally { for (const s of S) await s.close(); }
}
export async function render(job, onProgress, ctl) {
  await fontsReady();
  const S = [];
  const dir = dirOf('short' + (++seq)), fdir = new Directory(dir, 'f'); fdir.create();
  const out = new File(dir, 'wannastar_' + ((job.i || 0) + 1) + '.mp4');
  const E = ENC();
  let id = 0, pend = null;
  const cv = new CanvasEl(OW, OH), x = cv.getContext('2d');
  try {
    for (let i = 0; i < job.srcs.length; i++) S.push(await new Src(job.srcs[i].m, sideMax(job, i)).open());
    id = await E.begin({ output: strip(out.uri), fps: FPS, width: OW, height: OH, bitrate: 6000000, audio: job.aud && job.aud.m.audio !== false ? { src: strip(job.aud.m.uri), start: job.aud.s } : undefined });
    const N = Math.max(1, Math.floor(job.L * FPS));
    for (let n0 = 0; n0 < N; n0 += BATCH) {
      if (ctl && ctl.stop) throw new Error('stop');
      const ns = []; for (let n = n0; n < Math.min(N, n0 + BATCH); n++) ns.push(n);
      const IM = [];
      for (let i = 0; i < S.length; i++) IM.push(await S[i].at(ns.map((n) => +(job.srcs[i].s + n / FPS).toFixed(4))));
      const batch = [];
      ns.forEach((n, k) => {
        const F = S.map((_, i) => ({ fr: IM[i][k], m: job.srcs[i].m }));
        if (!F[0].fr) return;
        compose(x, F, job.srcs[0].s + n / FPS, job.c, OW, OH, job.lay, false, job.sub);
        batch.push(writeBytes(fdir, 'f' + String(n).padStart(5, '0') + '.jpg', cv.encode('jpg', 90)));
      });
      if (pend) await pend;
      pend = batch.length ? E.add(id, batch.map(strip)) : null;
      onProgress && onProgress(Math.min(0.98, (n0 + ns.length) / N));
      await sleep(0);
    }
    if (pend) await pend;
    pend = null;
    await E.finish(id); id = 0;
  } catch (e) {
    if (pend) { try { await pend; } catch (e2) {} }
    if (id) { try { await E.cancel(id); } catch (e2) {} }
    throw e;
  } finally {
    for (const s of S) await s.close();
    try { fdir.delete(); } catch (e) {}
    cv.dispose();
  }
  onProgress && onProgress(1);
  return out.uri;
}
export const IS_IOS = Platform.OS === 'ios';
