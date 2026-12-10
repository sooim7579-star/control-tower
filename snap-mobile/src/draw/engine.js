/* 카드·릴스·유튜브 썸네일·영상을 기기 안에서 만드는 곳. 그리기는 웹과 같은 코드(src/gen/webdraw.js)를 씀. */
import { Skia, ImageFormat } from '@shopify/react-native-skia';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { File, Directory, Paths } from 'expo-file-system';
import { encodeVideo } from './videoEncoder';
import { CanvasEl, ImageEl, fakeDocument } from './canvas2d';
import { makeDraw } from '../gen/webdraw';
import { loadBundledFonts } from './fonts';
import { CFG } from '../config';
import { T, LANG, FB, FD, FDW } from '../i18n';

export const fontsReady = () => loadBundledFonts();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- 작업 폴더 ---------- */
let seq = 0;
function workDir(name) {
  const d = new Directory(Paths.cache, 'ws', name);
  try { if (d.exists) d.delete(); } catch (e) {}
  d.create({ intermediates: true });
  return d;
}
export function writeBytes(dir, name, bytes) {
  const f = new File(dir, name);
  f.create({ overwrite: true });
  f.writeSync(bytes);
  return f.uri;
}

/* ---------- 사진·영상 불러오기 ---------- */
async function skImageFromUri(uri) {
  const data = await Skia.Data.fromURI(uri);
  return Skia.Image.MakeImageFromEncoded(data);
}
/* 사진: 방향을 바로잡고(휴대폰 회전 정보) 긴 변 2048로 맞춰 불러옴 */
export async function loadPhoto(asset) {
  const big = Math.max(asset.width || 0, asset.height || 0);
  const act = big > 2048 ? [{ resize: (asset.width || 1) >= (asset.height || 1) ? { width: 2048 } : { height: 2048 } }] : [];
  const r = await manipulateAsync(asset.uri, act, { compress: 0.94, format: SaveFormat.JPEG });
  const sk = await skImageFromUri(r.uri);
  if (!sk) throw new Error('image');
  return { kind: 'image', uri: r.uri, w: sk.width(), h: sk.height(), raw: new ImageEl(sk), el: new ImageEl(sk), sourceUri: asset.uri };
}
/* 영상: 앞 6초 장면을 초당 15장 JPEG로 꺼내 두고(앱 안 모듈, 정확한 시간), 그릴 때 그 시간 장면을 바로 읽어 씀 */
const VFPS = 15, VSEC = 6;
class VideoEl {
  constructor(paths, w, h) { this.paths = paths; this.vw = w; this.vh = h; this.img = null; this.cur = -1; }
  get videoWidth() { return this.vw; } get videoHeight() { return this.vh; }
  get naturalWidth() { return this.vw; } get naturalHeight() { return this.vh; }
  get width() { return this.vw; } get height() { return this.vh; }
  __seek(t) {
    const n = this.paths.length; if (!n) return;
    let i = Math.max(0, Math.min(n - 1, Math.round(t * VFPS)));
    while (i > 0 && !this.paths[i]) i--;
    if (i === this.cur && this.img) return;
    try {
      const im = Skia.Image.MakeImageFromEncoded(Skia.Data.fromBytes(new File('file://' + this.paths[i]).bytesSync()));
      if (im) { this.img = im; this.cur = i; }
    } catch (e) {}
  }
  __sk() { if (!this.img) this.__seek(0); return this.img; }
}
export async function loadVideo(asset) {
  const E = require('../../modules/ws-video-encoder').default;
  const src = decodeURI(String(asset.uri).replace(/^file:\/\//, ''));
  const inf = await E.vinfo(src);
  const dur = +inf.dur || 3;
  const dir = workDir('v' + (++seq));
  const times = []; for (let k = 0; k < Math.ceil(Math.min(VSEC, dur) * VFPS); k++) times.push(+(k / VFPS).toFixed(3));
  const id = await E.vopen(src, 960);
  let paths = [];
  try { paths = await E.vframes(id, times, decodeURI(dir.uri.replace(/^file:\/\//, ''))); } finally { try { await E.vclose(id); } catch (e) {} }
  if (!paths.some(Boolean)) throw new Error('video');
  const el = new VideoEl(paths, inf.w, inf.h);
  el.__seek(Math.min(1, dur / 2));
  if (!el.img) el.__seek(0);
  return { kind: 'video', uri: asset.uri, w: inf.w, h: inf.h, el, raw: el, dur, sourceUri: asset.uri };
}
/* 서버에 보낼 작은 사진(768px JPEG) */
export function jpegB64(src, max, q) {
  const w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height;
  if (!w || !h) return null;
  const s = Math.min(1, max / Math.max(w, h)), c = new CanvasEl(Math.round(w * s), Math.round(h * s));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c._snapshot().encodeToBase64(ImageFormat.JPEG, Math.round(q * 100));
}

/* ---------- 사진 색감(웹과 같은 계산을 그래픽 칩에서) ---------- */
const LOOK_SKSL = `
uniform shader image;
uniform float ex; uniform float cn; uniform float fd; uniform float tp; uniform float tn;
uniform float sat; uniform float vib; uniform float hiA; uniform float shA; uniform float gr;
uniform float3 hi; uniform float3 shc;
float f(float v, float g){ float t=min(255.0, v*ex*g); t=(t-128.0)*cn+128.0; t=fd+t*(255.0-fd)/255.0; return clamp(t,0.0,255.0); }
float hash(float2 p){ return fract(sin(dot(p, float2(12.9898,78.233)))*43758.5453); }
half4 main(float2 p){
  half4 c = image.eval(p);
  float3 v = float3(c.rgb)*255.0;
  float r=floor(f(floor(v.r+0.5),1.0+tp/200.0+tn/400.0)); float g=floor(f(floor(v.g+0.5),1.0-tn/200.0)); float b=floor(f(floor(v.b+0.5),1.0-tp/170.0+tn/400.0));
  float l=0.299*r+0.587*g+0.114*b; float mx=max(r,max(g,b)); float mn=min(r,min(g,b));
  float sv=sat*(1.0+vib*(1.0-(mx-mn)/255.0));
  float3 o=float3(l)+(float3(r,g,b)-float3(l))*sv;
  if(hiA>0.0){ float a=hiA*max(0.0,(l-128.0)/127.0); o+= (hi-o)*a; }
  if(shA>0.0){ float a2=shA*max(0.0,(128.0-l)/128.0); o+= (shc-o)*a2; }
  if(gr>0.0){ float n=(hash(p)-0.5)*gr*2.0; o+=float3(n); }
  return half4(half3(clamp(o/255.0,0.0,1.0)), 1.0);
}`;
let lookFx = null;
export function applyLook(img, L, maxS) {
  const sw = img.naturalWidth || img.videoWidth || img.width, sh = img.naturalHeight || img.videoHeight || img.height;
  const s = Math.min(1, (maxS || 1800) / Math.max(sw, sh)), w = Math.round(sw * s), h = Math.round(sh * s);
  const c = new CanvasEl(w, h), x = c.getContext('2d');
  x.drawImage(img, 0, 0, w, h);
  if (!L || L.id === 'none') return c;
  if (!lookFx) lookFx = Skia.RuntimeEffect.Make(LOOK_SKSL);
  const base = c._snapshot();
  const uni = [1 + (L.exp || 0) / 100, 1 + (L.con || 0) / 100, L.fade || 0, L.temp || 0, L.tint || 0, L.sat == null ? 1 : L.sat, L.vib || 0, L.hiA || 0, L.shA || 0, L.grain || 0,
    ...(L.hi || [0, 0, 0]), ...(L.sh || [0, 0, 0])];
  const shader = lookFx.makeShaderWithChildren(uni, [base.makeShaderOptions(0, 0, 1, 0)]);
  const p = Skia.Paint(); p.setShader(shader);
  const cv = c._canvas(); cv.drawRect(Skia.XYWHRect(0, 0, w, h), p); c._dirty = true;
  if (L.glow) {
    const sm = new CanvasEl(Math.max(1, Math.round(w / 14)), Math.max(1, Math.round(h / 14)));
    sm.getContext('2d').drawImage(c, 0, 0, sm.width, sm.height);
    x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = L.glow; x.drawImage(sm, 0, 0, w, h); x.restore();
  }
  if (L.vig) { const g2 = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,' + L.vig + ')'); x.fillStyle = g2; x.fillRect(0, 0, w, h); }
  return c;
}

/* ---------- 그리기 도구 묶음 ---------- */
export function drawer(media, result, place, cardStyle, thumbStyle) {
  return makeDraw({ document: fakeDocument, CFG, T, LANG, FB, FD, FDW, media, result, cardStyle, thumbStyle, place, thumbCanvas: () => new CanvasEl(1280, 720) });
}
export function looksList() { return makeDraw({ document: fakeDocument, CFG, T, LANG, FB, FD, FDW, media: [], result: null }).LOOKS; }

/* 카드 전부 → JPEG 파일 */
export async function renderCards(media, result, place, cardStyle) {
  await fontsReady();
  const D = drawer(media, result, place, cardStyle);
  const cvs = D.renderCards();
  const dir = workDir('cards' + (++seq));
  const out = [];
  for (let i = 0; i < cvs.length; i++) {
    out.push(writeBytes(dir, 'card_' + (i + 1) + '.jpg', cvs[i].encode('jpg', 92)));
    cvs[i].dispose();
    await sleep(0);
  }
  return out;
}
export async function renderThumb(media, result, thumbStyle) {
  await fontsReady();
  const D = drawer(media, result, '', 'auto', thumbStyle);
  const c = D.renderThumb(D.ytData());
  const dir = workDir('thumb' + (++seq));
  return writeBytes(dir, 'thumbnail.jpg', c.encode('jpg', 92));
}

/* 영상: 한 장면씩 그려 PNG로 저장 → 휴대폰 영상 부호기로 MP4(길이 정확히 기록) */
export async function renderVideo(kind, media, result, place, cardStyle, onProgress, job) {
  await fontsReady();
  const land = kind === 'yt';
  const D = drawer(media, result, place, cardStyle);
  const rl = result.reel || {};
  const W = land ? 1280 : 720, H = land ? 720 : 1280, FPS = 30;
  const cv = new CanvasEl(W, H);
  let o;
  if (land) {
    const y = D.ytData();
    o = { cv, lines: y.lines, hook: y.thumb, outro: rl.outro || T('outro'), hookI: Math.max(0, (y.n || 1) - 1) };
  } else {
    const tp = D.curTpl(), pt = ['edit', 'mini', 'full', 'film'].indexOf(tp) >= 0;
    o = { tpl: pt ? tp : '', pal: D.premPal(tp, D.srcOf(0) || new CanvasEl(2, 2)), place, cv, lines: rl.lines || [], hook: rl.hook || result.title, outro: rl.outro || T('outro') };
  }
  const st = D.makeVideo(o);
  const total = st.total, n = Math.ceil(total * FPS);
  const dir = workDir((land ? 'yt' : 'reel') + (++seq));
  const frames = new Directory(dir, 'f'); frames.create();
  for (let f = 0; f < n; f++) {
    if (job && job.stop) throw new Error('stopped');
    st.drawAt(f / FPS);
    writeBytes(frames, 'f' + String(f).padStart(5, '0') + '.png', cv.encode('png'));
    if (f % 3 === 0) { onProgress && onProgress(f / n * 0.92); await sleep(0); }
  }
  onProgress && onProgress(0.94);
  const outFile = new File(dir, land ? 'youtube.mp4' : 'reel.mp4');
  const strip = (u) => decodeURI(u.replace(/^file:\/\//, ''));
  await encodeVideo({ folder: strip(frames.uri).replace(/\/?$/, '/'), fps: FPS, width: W, height: H, output: strip(outFile.uri), container: 'mp4' });
  try { frames.delete(); } catch (e) {}
  onProgress && onProgress(1);
  return { uri: outFile.uri, total };
}
