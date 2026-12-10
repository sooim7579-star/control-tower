import glob, os, math
from engine import *

SRC = '/home/user/control-tower/promo-src/'
ICON = '/mnt/project-files/snap-deploy/icon-v3/icon-BC1v3-1024.png'

def bg_blur(im, dark=0.45):
    b = cover(im, 1.0).filter(ImageFilter.GaussianBlur(40))
    return Image.blend(b, Image.new('RGB', (W, H), (0, 0, 0)), dark)

def s_hook(photos, l1, l2, hl, per=0.42):
    ims = [load(p) for p in photos]
    def f(t, dur):
        i = min(int(t / per), len(ims) - 1)
        lt = (t - i * per) / per
        img = cover(ims[i], 1.12 - 0.06 * lt)
        img = Image.blend(img, Image.new('RGB', (W, H), (0, 0, 0)), 0.22)
        a1 = ease(t / 0.25); shadow_text(img, 700, l1, font('Bold', 86), alpha=a1, rise=int(30 * (1 - a1)))
        a2 = ease((t - 0.8) / 0.3)
        if a2 > 0: shadow_text(img, 820, l2, font('ExtraBold', 96), alpha=a2, rise=int(30 * (1 - a2)), hl=hl)
        ai_badge(img); return img
    return f

def s_made(l1, sub):
    icon = load(ICON)
    def f(t, dur):
        img = Image.new('RGB', (W, H), NIGHT)
        a = ease(t / 0.5); sz = int(260 * (0.8 + 0.2 * a))
        ic = icon.resize((sz, sz), Image.LANCZOS)
        paste_card(img, ic, W / 2, 700, r=int(sz * 0.22), shadow=False, alpha=a)
        d = ImageDraw.Draw(img)
        a2 = ease((t - 0.35) / 0.4)
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
        text_center(dl, 920 + int(20 * (1 - a2)), l1, font('ExtraBold', 88), fill=(255, 255, 255, int(255 * a2)), hl=None)
        a3 = ease((t - 0.8) / 0.4)
        text_center(dl, 1170, sub, font('Medium', 44), fill=GOLD + (int(255 * a3),))
        img.paste(lay, (0, 0), lay); return img
    return f

def s_pick(photos, title, scan_label='사진을 읽는 중…'):
    n = len(photos); cols = 3; rows = (n + cols - 1) // cols
    tile = 290; gap = 26
    ims = [load(p, (tile, tile)) for p in photos]
    gw = cols * tile + (cols - 1) * gap; gx = (W - gw) / 2
    gy = 640
    def f(t, dur):
        img = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(img)
        a = ease(t / 0.3)
        text_center(d, 400, title, font('ExtraBold', 82), fill=INK)
        for i, im in enumerate(ims):
            ai = ease((t - 0.15 - i * 0.12) / 0.3)
            if ai <= 0: continue
            sz = int(tile * (0.7 + 0.3 * ai))
            cx = gx + (i % cols) * (tile + gap) + tile / 2; cy = gy + (i // cols) * (tile + gap) + tile / 2
            paste_card(img, im.resize((sz, sz)), cx, cy, r=26, alpha=ai)
        st = (t - 1.6) / (dur - 1.8)
        if st > 0:
            lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
            gh = rows * tile + (rows - 1) * gap
            y = gy + gh * ease_io(min(st, 1))
            for k in range(40):
                dl.line([(gx - 20, y - k), (gx + gw + 20, y - k)], fill=GOLD + (int(150 * (1 - k / 40)),), width=1)
            dl.line([(gx - 20, y), (gx + gw + 20, y)], fill=GOLD + (255,), width=5)
            img.paste(lay, (0, 0), lay)
            d = ImageDraw.Draw(img)
            dots = '·' * (1 + int(t * 4) % 3)
            text_center(d, gy + rows * (tile + gap) + 60, scan_label, font('SemiBold', 46), fill=(150, 110, 50))
        return img
    return f

def s_story(top_png, l1, l2, strip=None, accent=(166, 116, 52)):
    src = Image.open(top_png).convert('RGB')
    box = src.crop((40, 292, 740, 622))
    bw = 980; box = box.resize((bw, int(box.size[1] * bw / box.size[0])), Image.LANCZOS)
    tone = src.crop((40, 645, 740, 872)); tone = tone.resize((bw, int(tone.size[1] * bw / tone.size[0])), Image.LANCZOS)
    tone_bg = Image.new('RGB', (bw + 40, tone.size[1] + 40), (243, 238, 231)); tone_bg.paste(tone, (20, 20))
    def f(t, dur):
        img = Image.new('RGB', (W, H), CREAM); d = ImageDraw.Draw(img)
        text_center(d, 420, l1, font('ExtraBold', 80), fill=INK, hl=l2 if False else None)
        a = ease((t - 0.25) / 0.35)
        if a > 0:
            lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
            text_center(dl, 525 + int(20 * (1 - a)), l2, font('ExtraBold', 80), fill=accent + (int(255 * a),))
            img.paste(lay, (0, 0), lay)
        b = ease((t - 0.5) / 0.5)
        if b > 0:
            s = 0.92 + 0.08 * b + 0.02 * max(0, t - 1)
            bi = box.resize((int(box.size[0] * s), int(box.size[1] * s)), Image.BICUBIC)
            paste_card(img, bi, W / 2, 960, r=int(36 * s), alpha=b)
        c = ease((t - 1.1) / 0.45)
        if strip:
            n = len(strip); tw = (980 - (n - 1) * 16) // n
            for i, p in enumerate(strip):
                ci = ease((t - 0.05 * i) / 0.3)
                if ci > 0: paste_card(img, load(p, (tw, tw)), (W - 980) / 2 + tw / 2 + i * (tw + 16), 1340 + int(30 * (1 - ci)), r=20, alpha=ci)
        elif c > 0:
            paste_card(img, tone_bg, W / 2, 1420 + int(30 * (1 - c)), r=30, shadow=True, alpha=c)
        return img
    return f

def s_cards(cards, title, per=0.78):
    ims = [load(c) for c in cards]; n = len(ims)
    blurs = {}
    def f(t, dur):
        i = min(int(t / per), n - 1); lt = (t - i * per)
        if i not in blurs: blurs[i] = bg_blur(ims[i], 0.5)
        img = blurs[i].copy()
        cw, ch = 860, 1075
        a = ease(lt / 0.28)
        def R(j):
            if (j, 'r') not in blurs: blurs[(j, 'r')] = ims[j].resize((cw, ch), Image.LANCZOS)
            return blurs[(j, 'r')]
        cur = R(i)
        if i > 0 and a < 1:
            prev = R(i - 1)
            paste_card(img, prev, W / 2 - 1100 * a, 1030, r=30)
        paste_card(img, cur, W / 2 + 1100 * (1 - a), 1030, r=30)
        shadow_text(img, 300, title, font('ExtraBold', 76), glow=120)
        d = ImageDraw.Draw(img)
        text_center(d, 1620, '%02d / %02d' % (i + 1, n), font('SemiBold', 36), fill=(255, 255, 255))
        ai_badge(img)
        return img
    return f

def s_reel(frames, title, sub=None, fps_src=None):
    ims = [Image.open(p).convert('RGB') for p in frames]
    def f(t, dur):
        k = min(int(t * 30), len(ims) - 1)
        sm = ims[k].resize((72, 128), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.BICUBIC)
        img = Image.blend(sm, Image.new('RGB', (W, H), (0, 0, 0)), 0.5)
        pw, ph = 640, 1138
        fr = cover(ims[k], 1.0, size=(pw, ph))
        paste_card(img, fr, W / 2, 1080, r=44)
        shadow_text(img, 250, title, font('ExtraBold', 74), glow=120)
        if sub: shadow_text(img, 345, sub, font('SemiBold', 46), glow=100)
        ai_badge(img); return img
    return f

def s_cta(price_line='출시 기념 30회 12,900원'):
    icon = load(ICON)
    def f(t, dur):
        img = Image.new('RGB', (W, H), NIGHT)
        lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
        a = ease(t / 0.4)
        ic = icon.resize((200, 200), Image.LANCZOS); paste_card(img, ic, W / 2, 470, r=44, shadow=False, alpha=a)
        text_center(dl, 610, 'WannaStar', font('Bold', 64), fill=(255, 255, 255, int(255 * a)))
        b = ease((t - 0.3) / 0.4)
        text_center(dl, 790, '사진만 고르면\n콘텐츠 완성', font('ExtraBold', 92), fill=(255, 255, 255, int(255 * b)), spacing=18)
        c = ease((t - 0.7) / 0.4)
        y = 1080
        for s, fs, col in [('지금 웹에서 바로 · 처음 3번 무료', 46, (220, 215, 235)), (price_line, 54, GOLD)]:
            text_center(dl, y, s, font('Bold', fs), fill=col + (int(255 * c),)); y += fs + 34
        e = ease((t - 1.1) / 0.4)
        url = 'wannastar.sumandshim.com'; f2 = font('Bold', 48); tw = dl.textlength(url, font=f2)
        dl.rounded_rectangle([(W - tw) / 2 - 44, 1300, (W + tw) / 2 + 44, 1400], 50, fill=GOLD + (int(255 * e),))
        dl.text(((W - tw) / 2, 1322), url, font=f2, fill=NIGHT + (int(255 * e),))
        text_center(dl, 1440, '프로필 링크에서 바로 써 보세요', font('Medium', 38), fill=(200, 195, 215, int(255 * e)))
        img.paste(lay, (0, 0), lay)
        return img
    return f
