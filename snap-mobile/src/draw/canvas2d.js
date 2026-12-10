/* 웹의 캔버스(2D) 그리기 명령을 그대로 받아 기기의 Skia 그래픽 엔진으로 그리는 어댑터.
   웹과 같은 그리기 코드(src/gen/webdraw.js)가 앱 안에서 같은 결과를 내도록 필요한 기능만 구현. */
import {
  Skia, BlendMode, PaintStyle, StrokeJoin, StrokeCap, TileMode, ClipOp,
  FilterMode, MipmapMode, AlphaType, ColorType, ImageFormat,
} from '@shopify/react-native-skia';
import { fontChain } from './fonts';

/* ---------- 색 ---------- */
const colorCache = new Map();
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (n) => { const k = (n + h * 12) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}
export function parseColor(str) {
  if (str == null) return [0, 0, 0, 1];
  str = String(str).trim();
  let c = colorCache.get(str);
  if (c) return c;
  const m = /^hsla?\(\s*([-\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(str);
  if (m) {
    const [r, g, b] = hslToRgb(+m[1], +m[2] / 100, +m[3] / 100);
    let a = m[4] == null ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4]);
    c = [r, g, b, a];
  } else {
    const f = Skia.Color(str);
    c = [f[0], f[1], f[2], f[3]];
  }
  if (colorCache.size > 2000) colorCache.clear();
  colorCache.set(str, c);
  return c;
}
function withAlpha(c, a) { return Float32Array.of(c[0], c[1], c[2], c[3] * a); }

const BLEND = {
  'source-over': BlendMode.SrcOver, screen: BlendMode.Screen, multiply: BlendMode.Multiply, lighter: BlendMode.Plus,
  overlay: BlendMode.Overlay, 'soft-light': BlendMode.SoftLight, 'destination-in': BlendMode.DstIn, 'destination-out': BlendMode.DstOut,
  'source-atop': BlendMode.SrcATop, 'source-in': BlendMode.SrcIn, copy: BlendMode.Src, darken: BlendMode.Darken, lighten: BlendMode.Lighten,
};

/* ---------- 그라데이션·무늬 ---------- */
class Grad {
  constructor(kind, a) { this.kind = kind; this.a = a; this.stops = []; }
  addColorStop(p, col) { this.stops.push([p, col]); }
  shader(alpha) {
    const st = this.stops.slice().sort((x, y) => x[0] - y[0]);
    if (!st.length) st.push([0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']);
    if (st.length === 1) st.push([1, st[0][1]]);
    const cols = st.map((s) => withAlpha(parseColor(s[1]), alpha)), pos = st.map((s) => s[0]);
    const a = this.a;
    if (this.kind === 'lin') return Skia.Shader.MakeLinearGradient({ x: a[0], y: a[1] }, { x: a[2], y: a[3] }, cols, pos, TileMode.Clamp);
    return Skia.Shader.MakeTwoPointConicalGradient({ x: a[0], y: a[1] }, a[2], { x: a[3], y: a[4] }, a[5], cols, pos, TileMode.Clamp);
  }
}
class Pattern {
  constructor(img) { this.img = img; }
  shader() { return this.img.makeShaderOptions(TileMode.Repeat, TileMode.Repeat, FilterMode.Linear, MipmapMode.None); }
}

/* ---------- 글꼴 ---------- */
const fontCache = new Map();
function parseFont(f) {
  const m = /^\s*(italic\s+)?(?:(normal|bold|\d{3})\s+)?([\d.]+)px\s+(.+)$/i.exec(String(f || ''));
  if (!m) return { italic: false, weight: 400, size: 10, family: 'sans-serif' };
  let w = m[2] === 'bold' ? 700 : m[2] && m[2] !== 'normal' ? +m[2] : 400;
  const fam = m[4].split(',')[0].trim().replace(/^["']|["']$/g, '');
  return { italic: !!m[1], weight: w, size: +m[3], family: fam };
}
function fontsFor(fstr) {
  let r = fontCache.get(fstr);
  if (r) return r;
  const p = parseFont(fstr);
  const chain = fontChain(p.family, p.weight, p.italic).map((tf) => {
    const f = Skia.Font(tf, p.size);
    try { f.setSubpixel(true); } catch (e) {}
    return f;
  });
  const m = chain[0].getMetrics();
  r = { chain, size: p.size, ascent: -m.ascent, descent: m.descent };
  if (fontCache.size > 400) fontCache.clear();
  fontCache.set(fstr, r);
  return r;
}
/* 글자마다 그 글자가 있는 글꼴을 골라 글리프·위치 목록을 만듦(없는 글자는 다음 글꼴로) */
const layoutCache = new Map();
function layout(fstr, text, spacing) {
  const key = fstr + '\u0001' + spacing + '\u0001' + text;
  let L = layoutCache.get(key);
  if (L) return L;
  const F = fontsFor(fstr);
  const chars = Array.from(String(text));
  const runs = []; let x = 0;
  let cur = null;
  for (const ch of chars) {
    let fi = 0, gid = 0;
    for (; fi < F.chain.length; fi++) { gid = F.chain[fi].getGlyphIDs(ch)[0] || 0; if (gid) break; }
    if (!gid) { fi = 0; gid = F.chain[0].getGlyphIDs(ch)[0] || 0; }
    const w = F.chain[fi].getGlyphWidths([gid])[0] || 0;
    if (!cur || cur.fi !== fi) { cur = { fi, font: F.chain[fi], glyphs: [], pos: [] }; runs.push(cur); }
    cur.glyphs.push(gid); cur.pos.push({ x, y: 0 });
    x += w + spacing;
  }
  if (chars.length && spacing) x -= spacing;
  L = { runs, width: x, F };
  if (layoutCache.size > 3000) layoutCache.clear();
  layoutCache.set(key, L);
  return L;
}

/* ---------- 상태 ---------- */
function defState() {
  return {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineJoin: 'miter', lineCap: 'butt', font: '10px sans-serif',
    textAlign: 'start', textBaseline: 'alphabetic', globalAlpha: 1, globalCompositeOperation: 'source-over',
    shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, letterSpacing: '0px', imageSmoothingQuality: 'high',
    imageSmoothingEnabled: true,
  };
}
const STATE_KEYS = Object.keys(defState());

export function imageOf(src) {
  if (!src) return null;
  if (src.__sk) return src.__sk();
  return null;
}

export class Ctx2D {
  constructor(el) {
    this.canvas = el; this._el = el; this._s = defState(); this._stack = [];
    this._pb = Skia.PathBuilder.Make();
    STATE_KEYS.forEach((k) => Object.defineProperty(this, k, { get: () => this._s[k], set: (v) => { this._s[k] = v; }, enumerable: true }));
  }
  get _c() { return this._el._canvas(); }
  _dirty() { this._el._dirty = true; }
  save() { this._stack.push({ ...this._s }); this._c.save(); }
  restore() { if (!this._stack.length) return; this._s = this._stack.pop(); this._c.restore(); }
  translate(x, y) { this._c.translate(x, y); }
  rotate(a) { this._c.rotate(a * 180 / Math.PI, 0, 0); }
  scale(x, y) { this._c.scale(x, y == null ? x : y); }
  setTransform() { this._c.restore(); this._c.save(); }
  resetTransform() { this.setTransform(); }

  /* 경로 */
  beginPath() { this._pb = Skia.PathBuilder.Make(); }
  moveTo(x, y) { this._pb.moveTo(x, y); }
  lineTo(x, y) { this._pb.lineTo(x, y); }
  quadraticCurveTo(a, b, c, d) { this._pb.quadTo(a, b, c, d); }
  bezierCurveTo(a, b, c, d, e, f) { this._pb.cubicTo(a, b, c, d, e, f); }
  arcTo(x1, y1, x2, y2, r) { this._pb.arcToTangent(x1, y1, x2, y2, r); }
  closePath() { this._pb.close(); }
  rect(x, y, w, h) { this._pb.addRect(Skia.XYWHRect(x, y, w, h)); }
  arc(x, y, r, a0, a1, ccw) {
    const oval = Skia.XYWHRect(x - r, y - r, r * 2, r * 2);
    let sweep = (a1 - a0) * 180 / Math.PI;
    if (ccw) sweep = sweep > 0 ? sweep - 360 * Math.ceil(sweep / 360) : sweep;
    else if (sweep < 0) sweep += 360 * Math.ceil(-sweep / 360);
    if (Math.abs(sweep) >= 359.999) {
      const s = a0 * 180 / Math.PI;
      this._pb.arcToOval(oval, s, 180 * Math.sign(sweep || 1), false);
      this._pb.arcToOval(oval, s + 180 * Math.sign(sweep || 1), 180 * Math.sign(sweep || 1), false);
    } else this._pb.arcToOval(oval, a0 * 180 / Math.PI, sweep, false);
  }
  _path() { return this._pb.build(); }

  /* 붓 */
  _paint(style, which) {
    const s = this._s, p = Skia.Paint();
    p.setAntiAlias(true);
    const v = which === 'stroke' ? s.strokeStyle : s.fillStyle;
    if (v instanceof Grad) { p.setShader(v.shader(1)); p.setAlphaf(s.globalAlpha); }
    else if (v instanceof Pattern) { p.setShader(v.shader()); p.setAlphaf(s.globalAlpha); }
    else p.setColor(withAlpha(parseColor(v), s.globalAlpha));
    p.setBlendMode(BLEND[s.globalCompositeOperation] ?? BlendMode.SrcOver);
    if (which === 'stroke') {
      p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(s.lineWidth);
      p.setStrokeJoin(s.lineJoin === 'round' ? StrokeJoin.Round : s.lineJoin === 'bevel' ? StrokeJoin.Bevel : StrokeJoin.Miter);
      p.setStrokeCap(s.lineCap === 'round' ? StrokeCap.Round : s.lineCap === 'square' ? StrokeCap.Square : StrokeCap.Butt);
    }
    this._shadow(p);
    return p;
  }
  _shadow(p) {
    const s = this._s;
    if (!(s.shadowBlur > 0 || s.shadowOffsetX || s.shadowOffsetY)) return;
    const sc = parseColor(s.shadowColor);
    if (!(sc[3] > 0)) return;
    p.setImageFilter(Skia.ImageFilter.MakeDropShadow(s.shadowOffsetX, s.shadowOffsetY, s.shadowBlur / 2, s.shadowBlur / 2, withAlpha(sc, s.globalAlpha), null));
  }
  fill() { this._c.drawPath(this._path(), this._paint(null, 'fill')); this._dirty(); }
  stroke() { this._c.drawPath(this._path(), this._paint(null, 'stroke')); this._dirty(); }
  clip() { this._c.clipPath(this._path(), ClipOp.Intersect, true); }
  fillRect(x, y, w, h) { this._c.drawRect(Skia.XYWHRect(x, y, w, h), this._paint(null, 'fill')); this._dirty(); }
  strokeRect(x, y, w, h) { this._c.drawRect(Skia.XYWHRect(x, y, w, h), this._paint(null, 'stroke')); this._dirty(); }
  clearRect(x, y, w, h) { const p = Skia.Paint(); p.setBlendMode(BlendMode.Clear); this._c.drawRect(Skia.XYWHRect(x, y, w, h), p); this._dirty(); }

  createLinearGradient(x0, y0, x1, y1) { return new Grad('lin', [x0, y0, x1, y1]); }
  createRadialGradient(x0, y0, r0, x1, y1, r1) { return new Grad('rad', [x0, y0, r0, x1, y1, r1]); }
  createPattern(src) { const im = imageOf(src); return im ? new Pattern(im) : null; }

  /* 그림 */
  drawImage(src, ...a) {
    const im = imageOf(src); if (!im) return;
    const iw = im.width(), ih = im.height();
    let sr, dr;
    if (a.length === 2) { sr = Skia.XYWHRect(0, 0, iw, ih); dr = Skia.XYWHRect(a[0], a[1], iw, ih); }
    else if (a.length === 4) { sr = Skia.XYWHRect(0, 0, iw, ih); dr = Skia.XYWHRect(a[0], a[1], a[2], a[3]); }
    else { sr = Skia.XYWHRect(a[0], a[1], a[2], a[3]); dr = Skia.XYWHRect(a[4], a[5], a[6], a[7]); }
    const p = Skia.Paint(); p.setAntiAlias(true); p.setAlphaf(this._s.globalAlpha);
    p.setBlendMode(BLEND[this._s.globalCompositeOperation] ?? BlendMode.SrcOver);
    this._shadow(p);
    const down = dr.width < iw * 0.6;
    this._c.drawImageRectOptions(im, sr, dr, FilterMode.Linear, down ? MipmapMode.Linear : MipmapMode.None, p);
    this._dirty();
  }

  /* 글자 */
  _spacing() { const v = parseFloat(this._s.letterSpacing); return isFinite(v) ? v : 0; }
  measureText(t) {
    const L = layout(this._s.font, t, this._spacing());
    return { width: L.width, actualBoundingBoxAscent: L.F.ascent, actualBoundingBoxDescent: L.F.descent, fontBoundingBoxAscent: L.F.ascent, fontBoundingBoxDescent: L.F.descent };
  }
  _text(t, x, y, which) {
    t = String(t == null ? '' : t); if (!t) return;
    const L = layout(this._s.font, t, this._spacing());
    const al = this._s.textAlign;
    if (al === 'center') x -= L.width / 2; else if (al === 'right' || al === 'end') x -= L.width;
    const bl = this._s.textBaseline;
    if (bl === 'middle') y += (L.F.ascent - L.F.descent) / 2;
    else if (bl === 'top' || bl === 'hanging') y += L.F.ascent;
    else if (bl === 'bottom' || bl === 'ideographic') y -= L.F.descent;
    const p = this._paint(null, which);
    for (const r of L.runs) this._c.drawGlyphs(r.glyphs, r.pos, x, y, r.font, p);
    this._dirty();
  }
  fillText(t, x, y) { this._text(t, x, y, 'fill'); }
  strokeText(t, x, y) { this._text(t, x, y, 'stroke'); }

  /* 픽셀 */
  getImageData(x, y, w, h) {
    const im = this._el._snapshot();
    const px = im.readPixels(x, y, { width: w, height: h, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
    const data = new Uint8ClampedArray(w * h * 4);
    if (px) data.set(px);
    return { data, width: w, height: h };
  }
  createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  putImageData(d, x, y) {
    const bytes = new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.byteLength);
    const im = Skia.Image.MakeImage({ width: d.width, height: d.height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul }, Skia.Data.fromBytes(bytes), d.width * 4);
    if (!im) return;
    const c = this._c; c.save(); c.resetMatrix && c.resetMatrix();
    const p = Skia.Paint(); p.setBlendMode(BlendMode.Src);
    c.drawImage(im, x, y, p); c.restore(); this._dirty();
  }
}

/* 웹의 <canvas>를 흉내 내는 그림판 */
export class CanvasEl {
  constructor(w = 300, h = 150) { this._w = w; this._h = h; this._surf = null; this._img = null; this._dirty = false; this._ctx = null; }
  get width() { return this._w; }
  set width(v) { v = Math.max(1, Math.round(v)); if (v !== this._w) { this._w = v; this._reset(); } }
  get height() { return this._h; }
  set height(v) { v = Math.max(1, Math.round(v)); if (v !== this._h) { this._h = v; this._reset(); } }
  get naturalWidth() { return this._w; }
  get naturalHeight() { return this._h; }
  _reset() { this._surf = null; this._img = null; this._ctx = null; }
  _canvas() {
    if (!this._surf) {
      this._surf = Skia.Surface.Make(this._w, this._h);
      if (!this._surf) throw new Error('surface ' + this._w + 'x' + this._h);
      this._surf.getCanvas().save();
    }
    return this._surf.getCanvas();
  }
  getContext() { if (!this._ctx) { this._canvas(); this._ctx = new Ctx2D(this); } return this._ctx; }
  _snapshot() {
    this._canvas();
    if (this._dirty || !this._img) { this._surf.flush && this._surf.flush(); this._img = this._surf.makeImageSnapshot(); this._dirty = false; }
    return this._img;
  }
  __sk() { return this._snapshot(); }
  encode(fmt = 'jpg', q = 92) { return this._snapshot().encodeToBytes(fmt === 'png' ? ImageFormat.PNG : ImageFormat.JPEG, q); }
  dispose() { this._surf = null; this._img = null; this._ctx = null; }
}

/* 불러온 사진(SkImage)을 웹의 <img>처럼 */
export class ImageEl {
  constructor(sk) { this._sk = sk; }
  get naturalWidth() { return this._sk.width(); }
  get naturalHeight() { return this._sk.height(); }
  get width() { return this._sk.width(); }
  get height() { return this._sk.height(); }
  __sk() { return this._sk; }
}

export const fakeDocument = { createElement: (t) => (t === 'canvas' ? new CanvasEl() : {}) };
