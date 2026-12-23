"""Upgrade all 30 Naruto 6x8 raw sprite sheets into full Viewer Euy standard clips:
- Smooth 8-direction clips for every existing Viewer Euy command:
  idle, walk, run, dance, wave, jump, cheer, spin, sit, sleep, panic, attack, skill, hurt, faint
- Each of the 30 characters gets their own iconic signature jutsu VFX in `skill` (combinedVfx: true).
- Tight per-clip auto-cropping with accurate feet pivot (px, py) matching Hero Pixel ML format.

Run with:
  /home/veilhimmm/GameDevTools/.venv/bin/python tools/upgrade_naruto_sprites.py
"""
from concurrent.futures import ProcessPoolExecutor
from collections import deque
from pathlib import Path
import json
import math
import os
import re
from PIL import Image, ImageDraw, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / 'assets' / 'anime-raw' / 'naruto'
OUT_DIR = ROOT / 'assets' / 'anime-packs' / 'naruto'
META_FILE = ROOT / 'assets' / 'anime-packs' / 'naruto.json'
CATALOG_JS = ROOT / 'anime-catalog.js'

DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']
DIR_VEC = {
    0: (0.0, 1.0),      # S
    1: (0.71, 0.71),    # SE
    2: (1.0, 0.0),      # E
    3: (0.71, -0.71),   # NE
    4: (0.0, -1.0),     # N
    5: (-0.71, -0.71),  # NW
    6: (-1.0, 0.0),     # W
    7: (-0.71, 0.71),   # SW
}

BASE_W, BASE_H = 80, 80
TARGET_H = 68
PIVOT_X, PIVOT_Y = 40, 74
BODY_SCALE = 0.68

# Signature jutsu definitions for all 30 Naruto characters:
# (skill_name, style, primary_rgb, secondary_rgb, accent_rgb)
SIGNATURE_SKILLS = {
    'naruto':    ('Rasengan',              'orb',      (56, 208, 255),  (195, 245, 255), (255, 195, 70)),
    'sasuke':    ('Chidori',               'lightning',(70, 185, 255),  (235, 248, 255), (140, 95, 255)),
    'kakashi':   ('Raikiri',               'lightning',(55, 215, 255),  (240, 252, 255), (235, 55, 65)),
    'itachi':    ('Amaterasu',             'flames',   (25, 18, 28),    (220, 35, 45),   (255, 110, 50)),
    'gaara':     ('Sabaku Kyū',            'vortex',   (215, 178, 105), (170, 130, 72),  (245, 222, 165)),
    'shikamaru': ('Kage Mane no Jutsu',    'shadow',   (32, 24, 52),    (95, 65, 155),   (15, 12, 24)),
    'rock-lee':  ('Hachimon Lotus',        'aura',     (65, 235, 115),  (255, 95, 70),   (215, 255, 220)),
    'neji':      ('Hakke Kaiten',          'dome',     (115, 215, 255), (225, 248, 255), (85, 155, 245)),
    'minato':    ('Hiraishin Rasengan',    'flash',    (255, 220, 65),  (70, 215, 255),  (255, 250, 210)),
    'jiraiya':   ('Katon: Endan',          'flames',   (255, 115, 35),  (255, 215, 75),  (220, 45, 30)),
    'obito':     ('Kamui Vortex',          'vortex',   (255, 125, 45),  (42, 26, 62),    (235, 45, 55)),
    'madara':    ('Susanoo Gouka',         'aura',     (65, 115, 255),  (245, 75, 45),   (175, 210, 255)),
    'pain':      ('Shinra Tensei',         'ring',     (175, 125, 255), (242, 232, 255), (105, 75, 210)),
    'kiba':      ('Gatsūga',               'drill',    (235, 235, 245), (175, 135, 95),  (125, 215, 255)),
    'deidara':   ('C3 Katsu!',             'burst',    (255, 175, 45),  (255, 245, 175), (245, 75, 35)),
    'sakura':    ('Shanarō! Impact',       'smash',    (255, 125, 185), (255, 215, 235), (225, 195, 155)),
    'hinata':    ('Jūho Sōshiken',         'twin',     (115, 135, 255), (195, 135, 255), (225, 240, 255)),
    'tsunade':   ('Byakugō Smash',         'smash',    (95, 240, 155),  (255, 218, 95),  (220, 255, 235)),
    'ino':       ('Shintenshin',           'ring',     (225, 135, 255), (255, 210, 245), (155, 215, 255)),
    'tenten':    ('Sōshōryū',              'volley',   (215, 225, 240), (255, 195, 85),  (155, 175, 215)),
    'temari':    ('Kamaitachi',            'wind',     (115, 245, 185), (235, 255, 248), (65, 195, 155)),
    'konan':     ('Shikigami Storm',       'petals',   (245, 248, 255), (175, 195, 255), (255, 145, 195)),
    'kushina':   ('Kongō Fūsa',            'chains',   (255, 200, 65),  (255, 242, 165), (245, 110, 55)),
    'kurenai':   ('Magen: Jubaku Satsu',   'petals',   (235, 65, 105),  (255, 175, 205), (95, 25, 55)),
    'anko':      ('Seneijashu',            'serpent',  (155, 75, 225),  (85, 225, 145),  (220, 185, 255)),
    'mei':       ('Yōton: Lava Wave',      'flames',   (255, 85, 35),   (255, 185, 65),  (195, 215, 235)),
    'karin':     ('Kagura Chains',         'chains',   (255, 95, 115),  (255, 215, 85),  (255, 235, 185)),
    'shizune':   ('Dokugiri Mist',         'mist',     (185, 75, 235),  (115, 235, 145), (235, 175, 255)),
    'rin':       ('Shōsen Jutsu',          'heal',     (85, 245, 185),  (195, 255, 235), (255, 245, 165)),
    'sarada':    ('Sharingan Smash',       'smash',    (245, 65, 85),   (255, 165, 205), (255, 225, 95)),
}


def remove_white_bg_floodfill(im):
    im = im.convert('RGBA')
    w, h = im.size
    pix = im.load()
    corners = [pix[0, 0], pix[w - 1, 0], pix[0, h - 1], pix[w - 1, h - 1]]
    if all(c[3] < 20 for c in corners):
        return im

    def is_bg(c):
        return c[3] < 20 or (c[0] > 238 and c[1] > 238 and c[2] > 238)

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(pix[x, y]):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(pix[x, y]):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    while q:
        x, y = q.popleft()
        pix[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx] and is_bg(pix[nx, ny]):
                    visited[idx] = 1
                    q.append((nx, ny))
    return im


def fit_base(crop):
    bb = crop.getbbox()
    cell = Image.new('RGBA', (BASE_W, BASE_H), (0, 0, 0, 0))
    if not bb:
        return cell
    sub = crop.crop(bb)
    sw, sh = sub.size
    scale = min(72 / max(1, sw), TARGET_H / max(1, sh))
    nw, nh = max(1, round(sw * scale)), max(1, round(sh * scale))
    resized = sub.resize((nw, nh), Image.Resampling.LANCZOS)
    r, g, b, a = resized.split()
    a = a.point(lambda v: 255 if v >= 120 else 0)
    resized = Image.merge('RGBA', (r, g, b, a))
    dx = PIVOT_X - nw // 2
    dy = PIVOT_Y - nh
    cell.alpha_composite(resized, (dx, dy))
    return cell


def place_sprite(canvas, base_im, px, py, dx=0, dy=0, sx=1.0, sy=1.0, rot=0.0, shear=0.0, tint=None, tint_amt=0.0, bright=1.0):
    im = base_im
    if bright != 1.0:
        rgb = ImageEnhance.Brightness(im.convert('RGB')).enhance(bright)
        im = Image.merge('RGBA', (*rgb.split(), im.getchannel('A')))
    if tint and tint_amt > 0:
        ov = Image.new('RGBA', im.size, (*tint, 255))
        ov.putalpha(im.getchannel('A'))
        im = Image.blend(im, ov, tint_amt)

    # Crop non-empty part around base pivot
    bb = im.getbbox()
    if not bb:
        return
    sub = im.crop(bb)
    sw, sh = sub.size
    # Offset from base pivot (PIVOT_X, PIVOT_Y) to sub top-left
    rel_x = bb[0] - PIVOT_X
    rel_y = bb[1] - PIVOT_Y

    if sx != 1.0 or sy != 1.0:
        nw = max(1, round(sw * sx))
        nh = max(1, round(sh * sy))
        sub = sub.resize((nw, nh), Image.Resampling.NEAREST)
        rel_x = round(rel_x * sx)
        rel_y = round(rel_y * sy)
        sw, sh = nw, nh

    if abs(shear) > 0.005:
        pad = max(2, int(abs(shear) * sh) + 2)
        tmp = Image.new('RGBA', (sw + pad * 2, sh), (0, 0, 0, 0))
        tmp.alpha_composite(sub, (pad, 0))
        # Shift top pixels by shear * (sh - y) while keeping bottom feet anchored
        # PIL AFFINE maps output (x,y) -> input (a*x + b*y + c, d*x + e*y + f)
        b_coef = shear
        c_coef = -shear * sh
        tmp = tmp.transform(tmp.size, Image.Transform.AFFINE, (1, b_coef, c_coef, 0, 1, 0), resample=Image.Resampling.NEAREST)
        sub = tmp
        rel_x -= pad
        sw = sub.size[0]

    if abs(rot) > 0.5:
        # Rotate around bottom-center (feet)
        foot_x = -rel_x
        foot_y = -rel_y
        pad = max(sw, sh)
        tmp = Image.new('RGBA', (sw + pad * 2, sh + pad * 2), (0, 0, 0, 0))
        tmp.alpha_composite(sub, (pad, pad))
        tmp = tmp.rotate(rot, resample=Image.Resampling.NEAREST, center=(pad + foot_x, pad + foot_y))
        nbb = tmp.getbbox()
        if not nbb:
            return
        sub = tmp.crop(nbb)
        rel_x = nbb[0] - (pad + foot_x)
        rel_y = nbb[1] - (pad + foot_y)

    tx = round(px + dx + rel_x)
    ty = round(py + dy + rel_y)
    canvas.alpha_composite(sub, (tx, ty))


def draw_star(dr, cx, cy, r, col):
    cx, cy, r = int(cx), int(cy), max(1, int(r))
    dr.line([(cx - r, cy), (cx + r, cy)], fill=col, width=1)
    dr.line([(cx, cy - r), (cx, cy + r)], fill=col, width=1)
    if r >= 3:
        d = max(1, r // 2)
        dr.point([(cx - d, cy - d), (cx + d, cy - d), (cx - d, cy + d), (cx + d, cy + d)], fill=col)


def draw_skill_vfx(canvas, px, py, row_idx, f_idx, total, style, c1, c2, c3, layer='front'):
    dr = ImageDraw.Draw(canvas, 'RGBA')
    t = f_idx / max(1, total - 1)
    vx, vy = DIR_VEC[row_idx]
    # Forward hand/strike center
    fx = px + vx * (14 + 14 * min(1.0, max(0.0, (t - 0.3) / 0.45)))
    fy = py - 24 + vy * (6 + 8 * min(1.0, max(0.0, (t - 0.3) / 0.45)))
    cx, cy = px, py - 22

    # Fade in & out alpha envelope
    if t < 0.15:
        env = t / 0.15
    elif t > 0.82:
        env = max(0.0, (1.0 - t) / 0.18)
    else:
        env = 1.0
    a_main = int(235 * env)
    a_soft = int(145 * env)
    a_core = int(255 * env)
    if a_main <= 5:
        return

    if layer == 'back':
        # Ground chakra ring / aura behind character
        if style in ('orb', 'aura', 'dome', 'ring', 'smash', 'heal', 'chains', 'flames', 'vortex'):
            rr = int(12 + 24 * math.sin(t * math.pi))
            dr.ellipse([px - rr, py - rr // 3 - 2, px + rr, py + rr // 3 + 2], outline=(*c1, a_soft), width=2)
            if style == 'aura':
                # Rising flame-like energy aura behind body
                for k in range(7):
                    ang = (k / 7.0) * math.pi + f_idx * 0.45
                    ax = px + math.cos(ang) * (14 + (k % 3) * 4)
                    ay = py - 8 - ((f_idx * 5 + k * 7) % 44)
                    dr.ellipse([ax - 4, ay - 6, ax + 4, ay + 6], fill=(*c1, int(130 * env)))
                    dr.ellipse([ax - 2, ay - 3, ax + 2, ay + 3], fill=(*c2, int(160 * env)))
        return

    # Front layer: signature jutsu VFX!
    if style == 'orb':
        # Rasengan: spinning concentric chakra orb + wind rings
        rad = int(5 + 14 * math.sin(min(1.0, t * 1.15) * math.pi))
        dr.ellipse([fx - rad - 3, fy - rad - 3, fx + rad + 3, fy + rad + 3], fill=(*c1, a_soft))
        dr.ellipse([fx - rad, fy - rad, fx + rad, fy + rad], fill=(*c1, a_main), outline=(*c2, a_core), width=2)
        inner = max(2, rad // 2)
        dr.ellipse([fx - inner, fy - inner, fx + inner, fy + inner], fill=(*c2, a_core))
        for k in range(4):
            ang = f_idx * 0.9 + k * math.pi / 2
            sx1 = fx + math.cos(ang) * (rad + 2)
            sy1 = fy + math.sin(ang) * (rad + 2)
            sx2 = fx + math.cos(ang + 0.6) * (rad + 6)
            sy2 = fy + math.sin(ang + 0.6) * (rad + 6)
            dr.line([(sx1, sy1), (sx2, sy2)], fill=(*c2, a_main), width=2)
        if t > 0.45:
            rr = int(10 + (t - 0.45) * 48)
            dr.ellipse([fx - rr, fy - rr // 2, fx + rr, fy + rr // 2], outline=(*c2, int(190 * env)), width=1)

    elif style == 'lightning':
        # Chidori / Raikiri: crackling jagged lightning bolts radiating from hand
        dr.ellipse([fx - 9, fy - 9, fx + 9, fy + 9], fill=(*c1, a_soft))
        dr.ellipse([fx - 5, fy - 5, fx + 5, fy + 5], fill=(*c2, a_core))
        for k in range(6):
            ang = (k / 6.0) * math.tau + f_idx * 0.7
            length = 12 + ((k * 7 + f_idx * 5) % 18)
            mx = fx + math.cos(ang) * (length * 0.5) + math.sin(ang) * (4 if (k + f_idx) % 2 else -4)
            my = fy + math.sin(ang) * (length * 0.5) - math.cos(ang) * (4 if (k + f_idx) % 2 else -4)
            ex = fx + math.cos(ang) * length
            ey = fy + math.sin(ang) * length
            dr.line([(fx, fy), (mx, my), (ex, ey)], fill=(*c1, a_main), width=2)
            dr.line([(fx, fy), (mx, my), (ex, ey)], fill=(*c2, a_core), width=1)
        if t > 0.4:
            # Piercing lightning lance forward
            lx, ly = fx + vx * 22, fy + vy * 12
            dr.line([(fx, fy), (lx, ly)], fill=(*c2, a_core), width=3)
            draw_star(dr, lx, ly, 6, (*c3, a_main))

    elif style == 'flames':
        # Amaterasu / Fireball / Lava wave: surging layered flames
        for k in range(10):
            prog = (t * 1.4 + k * 0.08) % 1.0
            spread = (k - 4.5) * 3.2
            bx = fx + vx * prog * 24 - vy * spread
            by = fy + vy * prog * 12 + vx * spread * 0.5 - prog * 14
            r = max(2, int(8 * (1.0 - prog * 0.6)))
            dr.ellipse([bx - r, by - r, bx + r, by + r], fill=(*c1, a_main))
            dr.ellipse([bx - r // 2, by - r // 2, bx + r // 2, by + r // 2], fill=(*c2, a_core))
        if t > 0.25:
            draw_star(dr, px + vx * 6, py - 38, 4, (*c3, a_core))

    elif style == 'vortex':
        # Sand Coffin / Kamui: spiraling vortex rings & particles
        for ring in range(3):
            rr = int(8 + ring * 9 + 6 * math.sin(t * math.pi))
            for k in range(6):
                ang = f_idx * 0.65 + ring * 1.1 + k * math.tau / 6
                sx = fx + math.cos(ang) * rr
                sy = fy + math.sin(ang) * (rr * 0.55)
                col = c1 if ring % 2 == 0 else c2
                dr.ellipse([sx - 3, sy - 3, sx + 3, sy + 3], fill=(*col, a_main))
        dr.ellipse([fx - 6, fy - 6, fx + 6, fy + 6], fill=(*c3, a_core))

    elif style == 'shadow':
        # Shadow Possession: jagged dark shadow tendrils snaking on ground
        for k in (-1, 0, 1):
            pts = [(px, py - 2)]
            for step in range(1, 6):
                dist = step * 8 * min(1.0, t * 1.6)
                wig = math.sin(f_idx * 0.9 + step * 1.3 + k) * 4
                sx = px + vx * dist - vy * (k * 7 + wig)
                sy = py - 2 + vy * dist * 0.6 + vx * (k * 5 + wig * 0.5)
                pts.append((sx, sy))
            dr.line(pts, fill=(*c1, a_core), width=4)
            dr.line(pts, fill=(*c2, a_soft), width=2)

    elif style == 'aura':
        # Eight Gates / Susanoo: massive explosive energy pillars & shockwave
        rr = int(14 + 22 * math.sin(t * math.pi))
        dr.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(*c1, a_main), width=3)
        for k in range(8):
            ang = f_idx * 0.5 + k * math.tau / 8
            x1 = cx + math.cos(ang) * (rr * 0.6)
            y1 = cy + math.sin(ang) * (rr * 0.6)
            x2 = cx + math.cos(ang) * (rr + 7)
            y2 = cy + math.sin(ang) * (rr + 7)
            dr.line([(x1, y1), (x2, y2)], fill=(*c2, a_core), width=2)

    elif style == 'dome':
        # Hakke Kaiten: spinning chakra barrier dome + trigram ring
        rr = int(16 + 18 * math.sin(t * math.pi))
        dr.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(*c1, int(95 * env)), outline=(*c2, a_core), width=2)
        for k in range(4):
            ang = f_idx * 0.8 + k * math.pi / 2
            x1 = cx + math.cos(ang) * rr
            y1 = cy + math.sin(ang) * (rr * 0.5)
            x2 = cx - math.cos(ang) * rr
            y2 = cy - math.sin(ang) * (rr * 0.5)
            dr.line([(x1, y1), (x2, y2)], fill=(*c2, a_main), width=2)

    elif style == 'flash':
        # Hiraishin Rasengan: yellow flash teleport streaks + cyan orb
        for k in range(5):
            y_off = -38 + k * 10
            dr.line([(px - 28, py + y_off), (px + 28, py + y_off)], fill=(*c1, int(170 * env)), width=2)
        rad = int(6 + 10 * math.sin(t * math.pi))
        dr.ellipse([fx - rad, fy - rad, fx + rad, fy + rad], fill=(*c2, a_main), outline=(*c3, a_core), width=2)
        draw_star(dr, fx, fy, rad + 4, (*c1, a_core))

    elif style == 'ring':
        # Shinra Tensei / Mind Transfer: concentric expanding shockwave rings
        for k in range(3):
            prog = (t * 1.3 + k * 0.25) % 1.0
            rr = int(6 + prog * 34)
            col = c1 if k % 2 == 0 else c2
            dr.ellipse([cx - rr, cy - rr * 0.7, cx + rr, cy + rr * 0.7], outline=(*col, int(230 * (1.0 - prog * 0.7) * env)), width=2)

    elif style == 'drill':
        # Fang Over Fang: twin spinning whirlwind cones
        for sgn in (-1, 1):
            for k in range(5):
                ang = f_idx * 1.1 + k * 1.2
                rr = 6 + k * 4
                ox = fx + sgn * 8 * (-vy) + math.cos(ang) * rr
                oy = fy + sgn * 5 * vx + math.sin(ang) * (rr * 0.5)
                dr.ellipse([ox - 4, oy - 3, ox + 4, oy + 3], fill=(*(c1 if k % 2 == 0 else c2), a_main))

    elif style == 'burst':
        # C3 Explosive Clay: glowing orb -> radial blast
        if t < 0.45:
            rad = int(5 + t * 18)
            dr.ellipse([fx - rad, fy - rad, fx + rad, fy + rad], fill=(*c2, a_core), outline=(*c1, a_main), width=2)
        else:
            bt = (t - 0.45) / 0.55
            rr = int(10 + bt * 28)
            dr.ellipse([fx - rr, fy - rr, fx + rr, fy + rr], fill=(*c1, int(175 * (1 - bt * 0.6))), outline=(*c2, a_core), width=2)
            for k in range(8):
                ang = k * math.tau / 8 + f_idx * 0.2
                dr.line([(fx, fy), (fx + math.cos(ang) * (rr + 6), fy + math.sin(ang) * (rr + 6))], fill=(*c3, a_core), width=2)

    elif style == 'smash':
        # Sakura / Tsunade / Sarada: glowing chakra fist -> ground shockwave + debris/petals
        if t < 0.45:
            dr.ellipse([fx - 7, fy - 7, fx + 7, fy + 7], fill=(*c1, a_main), outline=(*c2, a_core), width=2)
        else:
            bt = (t - 0.45) / 0.55
            rr = int(10 + bt * 32)
            dr.ellipse([px - rr, py - rr // 3, px + rr, py + rr // 3], outline=(*c1, a_core), width=3)
            for k in range(8):
                ang = k * math.tau / 8 + f_idx * 0.3
                sx = px + math.cos(ang) * (8 + bt * 26)
                sy = py - 4 - math.sin(bt * math.pi) * 20 + math.sin(ang) * 8
                dr.rectangle([sx - 2, sy - 2, sx + 2, sy + 2], fill=(*(c1 if k % 2 == 0 else c2), a_core))

    elif style == 'twin':
        # Hinata Twin Lion Fists: twin glowing aura fists left & right
        for sgn in (-1, 1):
            hx = fx + (-vy * 10 + 6) * sgn
            hy = fy + (vx * 6) * sgn
            rad = int(6 + 5 * math.sin(t * math.pi))
            dr.ellipse([hx - rad, hy - rad, hx + rad, hy + rad], fill=(*c1, a_main), outline=(*c3, a_core), width=2)
            dr.ellipse([hx - rad // 2, hy - rad // 2, hx + rad // 2, hy + rad // 2], fill=(*c2, a_core))

    elif style == 'volley':
        # Tenten: fan volley of silver kunai/shuriken
        for k in range(-3, 4):
            ang = math.atan2(vy, vx) + k * 0.25
            dist = 10 + t * 28
            kx = cx + math.cos(ang) * dist
            ky = cy + math.sin(ang) * dist * 0.7
            draw_star(dr, kx, ky, 4, (*c1, a_core))
            dr.point((kx, ky), fill=(*c2, a_core))

    elif style == 'wind':
        # Temari: sweeping crescent wind blades
        for k in range(3):
            prog = (t * 1.2 + k * 0.2) % 1.0
            rr = int(12 + prog * 24)
            start = int((math.degrees(math.atan2(vy, vx)) - 55 + f_idx * 18) % 360)
            dr.arc([cx - rr, cy - rr, cx + rr, cy + rr], start, start + 110, fill=(*c1, a_core), width=3)
            dr.arc([cx - rr + 3, cy - rr + 3, cx + rr - 3, cy + rr - 3], start + 10, start + 100, fill=(*c2, a_main), width=2)

    elif style == 'petals':
        # Konan / Kurenai: swirling storm of sharp paper/petals
        for k in range(12):
            ang = f_idx * 0.55 + k * math.tau / 12
            rr = 10 + (k % 4) * 6 + 10 * math.sin(t * math.pi)
            sx = cx + math.cos(ang) * rr
            sy = cy + math.sin(ang) * (rr * 0.6) - (k % 3) * 4
            col = c1 if k % 2 == 0 else c2
            dr.polygon([(sx, sy - 3), (sx + 3, sy), (sx, sy + 3), (sx - 3, sy)], fill=(*col, a_core))

    elif style == 'chains':
        # Kushina / Karin: radiating golden chakra chains
        for k in range(4):
            ang = math.atan2(vy, vx) + (k - 1.5) * 0.55
            length = 12 + 26 * math.sin(t * math.pi)
            pts = []
            for step in range(6):
                d = (step / 5.0) * length
                wig = math.sin(f_idx * 0.8 + step * 1.4 + k) * 3
                pts.append((cx + math.cos(ang) * d - math.sin(ang) * wig, cy + math.sin(ang) * d * 0.7 + math.cos(ang) * wig))
            dr.line(pts, fill=(*c1, a_core), width=3)
            dr.line(pts, fill=(*c2, a_core), width=1)

    elif style == 'serpent':
        # Anko: lunging chakra serpents
        for sgn in (-1, 1):
            pts = []
            for step in range(7):
                d = step * 6 * min(1.0, t * 1.5)
                wig = math.sin(f_idx * 1.0 + step * 1.1) * 5 * sgn
                pts.append((fx + vx * d - vy * wig, fy + vy * d * 0.6 + vx * wig))
            dr.line(pts, fill=(*c1, a_core), width=3)
            dr.ellipse([pts[-1][0] - 3, pts[-1][1] - 3, pts[-1][0] + 3, pts[-1][1] + 3], fill=(*c2, a_core))

    elif style == 'mist':
        # Shizune: expanding violet poison mist + glowing senbon
        for k in range(9):
            ang = k * math.tau / 9 + f_idx * 0.35
            rr = 8 + t * 22 + (k % 3) * 4
            sx = fx + math.cos(ang) * rr
            sy = fy + math.sin(ang) * (rr * 0.6)
            dr.ellipse([sx - 6, sy - 5, sx + 6, sy + 5], fill=(*c1, int(135 * env)))
            if k % 3 == 0:
                draw_star(dr, sx, sy, 3, (*c2, a_core))

    elif style == 'heal':
        # Rin: glowing emerald medical palm aura + rising light motes
        rr = int(12 + 12 * math.sin(t * math.pi))
        dr.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(*c1, int(90 * env)), outline=(*c2, a_core), width=2)
        for k in range(8):
            mx = cx + math.sin(k * 1.7 + f_idx * 0.4) * 18
            my = py - 8 - ((f_idx * 4 + k * 8) % 42)
            draw_star(dr, mx, my, 3, (*c3, a_core))


def render_clip_frames(grid, clip_name, skill_spec):
    """Returns (frames_by_row, cw, ch, px, py)."""
    # Canvas size: wider/taller for skill VFX, compact for standard actions
    if clip_name == 'skill':
        cw, ch, px, py = 116, 98, 58, 84
    elif clip_name in ('attack', 'jump', 'run', 'faint'):
        cw, ch, px, py = 96, 92, 48, 80
    else:
        cw, ch, px, py = 88, 88, 44, 78

    counts = {
        'idle': 8, 'walk': 8, 'run': 8, 'dance': 12, 'wave': 8,
        'jump': 10, 'cheer': 10, 'spin': 8, 'sit': 6, 'sleep': 8,
        'panic': 8, 'attack': 10, 'skill': 16, 'hurt': 6, 'faint': 8,
    }
    n = counts[clip_name]
    rows_out = []

    for r in range(8):
        row_poses = grid[r]  # [idle0, idle1, walk0, walk1, walk2, attack0]
        vx, vy = DIR_VEC[r]
        frames = []
        for f in range(n):
            t = f / max(1, n - 1)
            phase = f / n
            im = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
            dr = ImageDraw.Draw(im, 'RGBA')

            if clip_name == 'idle':
                base = row_poses[0 if (f // 2) % 2 == 0 else 1]
                sy = 1.0 + 0.025 * math.sin(phase * math.tau)
                sx = 1.0 - 0.015 * math.sin(phase * math.tau)
                place_sprite(im, base, px, py, sx=sx, sy=sy)

            elif clip_name == 'walk':
                seq = [2, 3, 4, 3, 2, 3, 4, 3]
                base = row_poses[seq[f % len(seq)]]
                bob = -round(abs(math.sin(phase * math.tau * 2)) * 2.5)
                place_sprite(im, base, px, py, dy=bob)

            elif clip_name == 'run':
                seq = [2, 4, 3, 2, 4, 3, 2, 4]
                base = row_poses[seq[f % len(seq)]]
                bob = -round(abs(math.sin(phase * math.tau * 2)) * 4.0)
                lean = 0.22 if vx >= 0 else -0.22
                # Wind speed lines behind ninja
                for k in range(3):
                    lx = px - vx * (14 + k * 7)
                    ly = py - 18 - k * 10 + (f % 2) * 2
                    dr.line([(lx, ly), (lx - vx * 10, ly)], fill=(225, 240, 255, 165), width=1)
                place_sprite(im, base, px, py, dy=bob, shear=lean)

            elif clip_name == 'dance':
                beat = math.sin(phase * math.tau * 2)
                sway = math.sin(phase * math.tau)
                base = row_poses[2 if f % 4 == 0 else 4 if f % 4 == 2 else 1]
                dy = -round(abs(beat) * 5.0)
                dx = round(sway * 4.5)
                rot = sway * 8.0
                place_sprite(im, base, px, py, dx=dx, dy=dy, sx=1.0 - abs(beat) * 0.05, sy=1.0 + abs(beat) * 0.05, rot=rot)
                # Music sparkle notes
                if f % 2 == 0:
                    nx = px + (18 if f % 4 == 0 else -18)
                    ny = py - 48 - (f % 3) * 4
                    draw_star(dr, nx, ny, 3, (255, 225, 95, 220))

            elif clip_name == 'wave':
                sway = math.sin(phase * math.tau)
                base = row_poses[1 if f % 2 == 0 else 5]
                place_sprite(im, base, px, py, dy=-round(abs(sway) * 2.5), rot=sway * 5.5)
                if f % 2 == 1:
                    draw_star(dr, px + 16, py - 44, 3, (255, 240, 120, 225))

            elif clip_name == 'jump':
                if f < 2:
                    place_sprite(im, row_poses[0], px, py, sx=1.10, sy=0.86)
                elif f < 8:
                    jt = (f - 2) / 5.0
                    arc = math.sin(jt * math.pi)
                    place_sprite(im, row_poses[5 if arc > 0.5 else 2], px, py, dy=-round(arc * 18), sx=0.95, sy=1.06)
                else:
                    place_sprite(im, row_poses[0], px, py, sx=1.12, sy=0.84)
                    # Landing dust puff
                    dr.ellipse([px - 18, py - 5, px - 8, py + 2], fill=(220, 225, 235, 160))
                    dr.ellipse([px + 8, py - 5, px + 18, py + 2], fill=(220, 225, 235, 160))

            elif clip_name == 'cheer':
                hop = abs(math.sin(phase * math.tau * 2))
                base = row_poses[5 if hop > 0.45 else 1]
                place_sprite(im, base, px, py, dy=-round(hop * 8), sx=1.0 - hop * 0.04, sy=1.0 + hop * 0.05)
                # Celebration sparkles
                for k in range(3):
                    ang = phase * math.tau + k * 2.1
                    sx = px + math.cos(ang) * 20
                    sy = py - 42 + math.sin(ang) * 10
                    draw_star(dr, sx, sy, 3, ((255, 225, 85) if k % 2 == 0 else (120, 235, 255)) + (225,))

            elif clip_name == 'spin':
                spin_row = (r + f) % 8
                base = grid[spin_row][1 if f % 2 == 0 else 3]
                dr.ellipse([px - 18, py - 6, px + 18, py + 3], outline=(210, 235, 255, 150), width=1)
                place_sprite(im, base, px, py, dy=-2)

            elif clip_name == 'sit':
                base = row_poses[0 if f % 3 != 0 else 1]
                breath = 0.02 * math.sin(phase * math.tau)
                place_sprite(im, base, px, py, dy=2, sx=1.08, sy=0.80 + breath)

            elif clip_name == 'sleep':
                base = row_poses[0]
                breath = 0.025 * math.sin(phase * math.tau)
                place_sprite(im, base, px, py, dy=3, sx=1.10, sy=0.76 + breath, rot=6.0)
                # Floating pixel Zzz
                zy = py - 38 - int((f / n) * 16)
                zx = px + 12 + int(math.sin(phase * math.tau) * 3)
                col = (195, 225, 255, 230)
                dr.line([(zx, zy), (zx + 5, zy), (zx, zy + 5), (zx + 5, zy + 5)], fill=col, width=1)

            elif clip_name == 'panic':
                jx = (3 if f % 2 == 0 else -3)
                jy = -round(abs(math.sin(phase * math.tau * 2)) * 4)
                place_sprite(im, row_poses[2 if f % 2 == 0 else 4], px, py, dx=jx, dy=jy, rot=jx * 2.0)
                # Flashing red ! mark + sweat drop
                if f % 2 == 0:
                    dr.line([(px, py - 62), (px, py - 54)], fill=(255, 75, 85, 240), width=2)
                    dr.point((px, py - 51), fill=(255, 75, 85, 240))
                dr.ellipse([px + 14, py - 46 + (f % 3) * 3, px + 17, py - 41 + (f % 3) * 3], fill=(120, 210, 255, 220))

            elif clip_name == 'attack':
                if f < 2:
                    # Anticipation pullback
                    place_sprite(im, row_poses[0], px, py, dx=-vx * 4, dy=-vy * 2, sx=1.05, sy=0.95)
                elif f < 7:
                    # Lunge strike + crisp kunai/chakra slash arc
                    at = (f - 2) / 4.0
                    lunge = math.sin(at * math.pi)
                    place_sprite(im, row_poses[5], px, py, dx=vx * (9 * lunge), dy=vy * (4 * lunge), shear=(0.14 if vx >= 0 else -0.14) * lunge)
                    if 0.1 <= at <= 0.85:
                        cx = px + vx * 16
                        cy = py - 24 + vy * 8
                        ang = math.degrees(math.atan2(vy, vx))
                        dr.arc([cx - 18, cy - 16, cx + 18, cy + 16], ang - 65, ang + 65, fill=(235, 248, 255, 235), width=3)
                        dr.arc([cx - 14, cy - 12, cx + 14, cy + 12], ang - 50, ang + 50, fill=(115, 215, 255, 195), width=2)
                else:
                    place_sprite(im, row_poses[1], px, py)

            elif clip_name == 'skill':
                _, style, c1, c2, c3 = skill_spec
                draw_skill_vfx(im, px, py, r, f, n, style, c1, c2, c3, layer='back')
                if f < 4:
                    # Charge anticipation
                    place_sprite(im, row_poses[1], px, py, dx=-vx * 3, sx=1.06, sy=0.93, bright=1.08)
                elif f < 12:
                    # Unleash signature jutsu!
                    st = (f - 4) / 7.0
                    lunge = math.sin(st * math.pi)
                    place_sprite(im, row_poses[5], px, py, dx=vx * (10 * lunge), dy=-round(lunge * 4) + vy * (4 * lunge), bright=1.12)
                else:
                    place_sprite(im, row_poses[0], px, py)
                draw_skill_vfx(im, px, py, r, f, n, style, c1, c2, c3, layer='front')

            elif clip_name == 'hurt':
                recoil = math.sin(t * math.pi)
                place_sprite(
                    im, row_poses[0 if f % 2 == 0 else 1], px, py,
                    dx=-vx * (7 * recoil), dy=-vy * (3 * recoil),
                    rot=(-10 if vx >= 0 else 10) * recoil,
                    tint=(255, 95, 95), tint_amt=0.45 * recoil,
                )
                if f < 3:
                    draw_star(dr, px + vx * 8, py - 26, 6, (255, 240, 175, 235))

            elif clip_name == 'faint':
                if f < 2:
                    place_sprite(im, row_poses[0], px, py, dx=-vx * 4, tint=(255, 100, 100), tint_amt=0.35)
                elif f < 5:
                    ft = (f - 1) / 4.0
                    place_sprite(im, row_poses[0], px, py, dy=round(ft * 6), rot=ft * 90.0)
                else:
                    place_sprite(im, row_poses[0], px, py, dy=6, rot=90.0)
                    # Dizzy stars
                    ang = f * 1.4
                    draw_star(dr, px - 14 + math.cos(ang) * 5, py - 18 + math.sin(ang) * 3, 2, (255, 230, 95, 225))
                    draw_star(dr, px - 14 - math.cos(ang) * 5, py - 18 - math.sin(ang) * 3, 2, (255, 230, 95, 225))

            frames.append(im)
        rows_out.append(frames)

    # Tight auto-crop across all 8 rows x n frames (keeps pivot consistent & minimizes PNG size)
    min_x, min_y, max_x, max_y = cw, ch, 0, 0
    for row in rows_out:
        for im in row:
            bb = im.getbbox()
            if bb:
                min_x = min(min_x, bb[0])
                min_y = min(min_y, bb[1])
                max_x = max(max_x, bb[2])
                max_y = max(max_y, bb[3])
    if max_x <= min_x or max_y <= min_y:
        return rows_out, cw, ch, px, py

    pad = 2
    x0 = max(0, min_x - pad)
    y0 = max(0, min_y - pad)
    x1 = min(cw, max_x + pad)
    y1 = min(ch, max_y + pad)
    nw, nh = x1 - x0, y1 - y0
    npx, npy = px - x0, py - y0

    cropped_rows = [[im.crop((x0, y0, x1, y1)) for im in row] for row in rows_out]
    return cropped_rows, nw, nh, npx, npy


def save_sheet(rows_frames, cell_w, cell_h, out_path):
    cols = len(rows_frames[0])
    sheet = Image.new('RGBA', (cols * cell_w, 8 * cell_h), (0, 0, 0, 0))
    for r, row in enumerate(rows_frames):
        for c, im in enumerate(row):
            sheet.alpha_composite(im, (c * cell_w, r * cell_h))
    sheet.save(out_path, optimize=True)
    return cols * cell_w, 8 * cell_h


def process_one(args):
    raw_path_str, meta_info = args
    raw_path = Path(raw_path_str)
    # Strip numeric prefix like "01_naruto.png" -> "naruto"
    cid = re.sub(r'^\d+_', '', raw_path.stem).lower().replace('_', '-').replace(' ', '-')
    im = remove_white_bg_floodfill(Image.open(raw_path))
    w, h = im.size
    cw, ch = w / 6.0, h / 8.0

    grid = []
    for r in range(8):
        row = []
        for c in range(6):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            row.append(fit_base(im.crop(box)))
        grid.append(row)

    char_dir = OUT_DIR / cid
    char_dir.mkdir(parents=True, exist_ok=True)
    rel_base = f'assets/anime-packs/naruto/{cid}'
    skill_spec = SIGNATURE_SKILLS.get(cid, ('Chakra Burst', 'orb', (85, 205, 255), (225, 245, 255), (255, 215, 95)))
    skill_name = skill_spec[0]

    clip_defs = [
        ('idle',   10, True,  False, []),
        ('walk',   14, True,  False, [{'frame': 0, 'event': 'footstep'}, {'frame': 4, 'event': 'footstep'}]),
        ('run',    18, True,  False, [{'frame': 0, 'event': 'footstep'}, {'frame': 4, 'event': 'footstep'}]),
        ('dance',  14, True,  False, []),
        ('wave',   12, True,  False, []),
        ('jump',   16, False, False, []),
        ('cheer',  14, True,  False, []),
        ('spin',   16, True,  False, []),
        ('sit',     6, True,  False, []),
        ('sleep',   6, True,  False, []),
        ('panic',  18, True,  False, []),
        ('attack', 18, False, True,  [{'frame': 2, 'event': 'anticipation'}, {'frame': 4, 'event': 'impact'}, {'frame': 7, 'event': 'recovery'}]),
        ('skill',  20, False, True,  [{'frame': 3, 'event': 'anticipation'}, {'frame': 8, 'event': 'impact'}, {'frame': 12, 'event': 'recovery'}]),
        ('hurt',   16, False, False, []),
        ('faint',  12, False, False, []),
    ]

    clips_meta = {}
    for cname, fps, loop, combined_vfx, events in clip_defs:
        rows_frames, fw, fh, fpx, fpy = render_clip_frames(grid, cname, skill_spec)
        cols = len(rows_frames[0])
        out_png = char_dir / f'{cname}-0.png'
        sw, sh = save_sheet(rows_frames, fw, fh, out_png)
        clips_meta[cname] = {
            'w': fw,
            'h': fh,
            'px': fpx,
            'py': fpy,
            'directions': DIRS,
            'frames': cols,
            'fps': fps,
            'loop': loop,
            'pages': [{
                'url': f'{rel_base}/{cname}-0.png',
                'start': 0,
                'columns': cols,
                'width': sw,
                'height': sh,
            }],
            'events': events,
            'combinedVfx': combined_vfx,
        }

    entry = {
        'name': meta_info.get('name', cid.replace('-', ' ').title()),
        'pack': 'naruto',
        'gender': meta_info.get('gender', 'male'),
        'role': meta_info.get('role', 'sword'),
        'aliases': meta_info.get('aliases', []),
        'signatureSkill': skill_name,
        'bodyScale': BODY_SCALE,
        'map': {
            'idle': 'idle',
            'walk': 'walk',
            'run': 'run',
            'stance': 'idle',
            'chat': 'idle',
            'dance': 'dance',
            'wave': 'wave',
            'jump': 'jump',
            'cheer': 'cheer',
            'clap': 'cheer',
            'spin': 'spin',
            'sit': 'sit',
            'sleep': 'sleep',
            'panic': 'panic',
            'hearts': 'cheer',
            'gift': 'cheer',
            'coins': 'cheer',
            'peek': 'cheer',
            'levelup': 'cheer',
            'victory': 'cheer',
            'attack': 'attack',
            'combo': 'skill',
            'jump_attack': 'skill',
            'bow': 'attack',
            'cast': 'skill',
            'skill': 'skill',
            'hurt': 'hurt',
            'dodge': 'hurt',
            'faint': 'faint',
            'revive': 'cheer',
        },
        'clips': clips_meta,
    }
    (char_dir / 'manifest.json').write_text(json.dumps(entry, indent=2), encoding='utf-8')
    return cid, entry


def main():
    meta_map = {}
    if META_FILE.exists():
        data = json.loads(META_FILE.read_text(encoding='utf-8'))
        meta_map = {c['id']: c for c in data.get('characters', [])}

    raw_files = sorted(p for p in RAW_DIR.glob('*.png') if not p.name.startswith('ref_'))
    tasks = []
    for p in raw_files:
        cid = re.sub(r'^\d+_', '', p.stem).lower().replace('_', '-').replace(' ', '-')
        tasks.append((str(p), meta_map.get(cid, {})))

    print(f'Upgrading {len(tasks)} Naruto characters to 15-clip Viewer Euy standard...')
    catalog = {}
    workers = max(1, min(2, os.cpu_count() or 1))
    with ProcessPoolExecutor(max_workers=workers) as ex:
        for cid, entry in ex.map(process_one, tasks):
            catalog[cid] = entry
            print(f'  OK {cid:<10} | {entry["name"]:<10} | skill: {entry["signatureSkill"]}', flush=True)

    content = (
        "'use strict';\n"
        f"const ViewerAnimeCatalog = {json.dumps(catalog, separators=(',', ':'))};\n"
        "if (typeof module !== 'undefined') module.exports = ViewerAnimeCatalog;\n"
    )
    CATALOG_JS.write_text(content, encoding='utf-8')
    print(f'Wrote {CATALOG_JS.name} with {len(catalog)} characters x 15 clips each!')


if __name__ == '__main__':
    main()
