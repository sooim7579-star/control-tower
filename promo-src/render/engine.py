import math, os, subprocess, glob
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

W, H, FPS = 1080, 1920, 30
FD = os.path.expanduser('~/.fonts/pt/public/static/')
def font(w, s): return ImageFont.truetype(FD + 'Pretendard-%s.otf' % w, s)

NIGHT = (21, 18, 43); GOLD = (232, 194, 106); CREAM = (243, 238, 231); INK = (30, 26, 40)

def ease(x):
    x = max(0, min(1, x)); return 1 - (1 - x) ** 3
def ease_io(x):
    x = max(0, min(1, x)); return x * x * (3 - 2 * x)

_cache = {}
def load(p, size=None):
    k = (p, size)
    if k not in _cache:
        im = ImageOps.exif_transpose(Image.open(p)).convert('RGB')
        if size: im = ImageOps.fit(im, size, Image.LANCZOS)
        _cache[k] = im
    return _cache[k]

def cover(im, zoom=1.0, cx=0.5, cy=0.5, size=(W, H)):
    """crop im to size aspect with zoom (>=1) around cx,cy"""
    tw, th = size; iw, ih = im.size
    s = max(tw / iw, th / ih) * zoom
    cw, ch = tw / s, th / s
    x0 = min(max(cx * iw - cw / 2, 0), iw - cw); y0 = min(max(cy * ih - ch / 2, 0), ih - ch)
    return im.resize(size, Image.BICUBIC, box=(x0, y0, x0 + cw, y0 + ch))

def rounded(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], r, fill=255)
    return m

def paste_card(bg, im, cx, cy, r=28, shadow=True, alpha=1.0):
    w, h = im.size; x, y = int(cx - w / 2), int(cy - h / 2)
    if shadow:
        sh = Image.new('RGBA', (w + 120, h + 120), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle([60, 75, 60 + w, 75 + h], r, fill=(0, 0, 0, int(110 * alpha)))
        sh = sh.filter(ImageFilter.GaussianBlur(28)); bg.paste(sh, (x - 60, y - 60), sh)
    m = rounded(im, r)
    if alpha < 1: m = m.point(lambda v: int(v * alpha))
    bg.paste(im, (x, y), m)

def text_center(d, y, s, f, fill=(255, 255, 255), stroke=0, sfill=(0, 0, 0), spacing=14, hl=None, hlfill=GOLD):
    lines = s.split('\n'); yy = y
    for ln in lines:
        bw = d.textlength(ln, font=f); x = (W - bw) / 2
        if hl and hl in ln:
            a, b = ln.split(hl, 1)
            d.text((x, yy), a, font=f, fill=fill, stroke_width=stroke, stroke_fill=sfill); x += d.textlength(a, font=f)
            d.text((x, yy), hl, font=f, fill=hlfill, stroke_width=stroke, stroke_fill=sfill); x += d.textlength(hl, font=f)
            d.text((x, yy), b, font=f, fill=fill, stroke_width=stroke, stroke_fill=sfill)
        else:
            d.text((x, yy), ln, font=f, fill=fill, stroke_width=stroke, stroke_fill=sfill)
        yy += f.size + spacing
    return yy

def shadow_text(img, y, s, f, fill=(255, 255, 255), alpha=1.0, rise=0, hl=None, hlfill=GOLD, spacing=14, glow=150):
    """big caption with soft dark glow (readable on photos)"""
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    text_center(d, y + rise, s, f, fill=(0, 0, 0, int(glow * alpha)), stroke=6, sfill=(0, 0, 0, int(glow * alpha)), spacing=spacing)
    lay = lay.filter(ImageFilter.GaussianBlur(14))
    d = ImageDraw.Draw(lay)
    c = fill + (int(255 * alpha),) if len(fill) == 3 else fill
    hc = hlfill + (int(255 * alpha),)
    text_center(d, y + rise, s, f, fill=c, spacing=spacing, hl=hl, hlfill=hc)
    img.paste(lay, (0, 0), lay)

def ai_badge(img, dark=False):
    d = ImageDraw.Draw(img); f = font('Medium', 24)
    t = 'AI로 만든 결과물 포함'
    col = (255, 255, 255, 170) if not dark else (60, 55, 70)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
    tw = dl.textlength(t, font=f)
    dl.rounded_rectangle([W - tw - 76, 96, W - 40, 142], 23, fill=(0, 0, 0, 70) if not dark else (255, 255, 255, 140))
    dl.text((W - tw - 58, 105), t, font=f, fill=(255, 255, 255, 230) if not dark else (60, 55, 70, 255))
    img.paste(lay, (0, 0), lay)

class Reel:
    def __init__(self, out):
        self.out = out; self.scenes = []
    def add(self, dur, fn):
        self.scenes.append((dur, fn))
    def render(self, preview_dir=None, previews=()):
        total = sum(d for d, _ in self.scenes)
        nfr = int(round(total * FPS))
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                              '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
                              '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', str(FPS),
                              '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', self.out], stdin=subprocess.PIPE)
        fi = 0; t0 = 0
        for dur, fn in self.scenes:
            n = int(round((t0 + dur) * FPS)) - int(round(t0 * FPS))
            for k in range(n):
                img = fn(k / FPS, dur)
                if img.mode != 'RGB': img = img.convert('RGB')
                p.stdin.write(img.tobytes())
                if preview_dir and fi in previews: img.save('%s/f%04d.jpg' % (preview_dir, fi), quality=85)
                fi += 1
            t0 += dur
        p.stdin.close(); p.wait()
        return total
