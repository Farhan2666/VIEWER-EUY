"""Import 6x8 8-direction anime chibi sprite sheets (generated via Nano Banana / AI)
into Viewer Euy's native 8-direction sprite format + anime-catalog.js.

Drop raw 6x8 PNGs into:
  assets/anime-raw/<pack>/<character_id>.png
Example:
  assets/anime-raw/naruto/naruto.png
  assets/anime-raw/naruto/sasuke.png
  assets/anime-raw/naruto/kakashi.png
  assets/anime-raw/naruto/itachi.png
  assets/anime-raw/naruto/gaara.png

Run:
  python3 tools/import_anime_sprites.py
"""
from PIL import Image, ImageChops
from pathlib import Path
from collections import deque
import json

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / 'assets' / 'anime-raw'
OUT_DIR = ROOT / 'assets' / 'anime-packs'
CATALOG_JS = ROOT / 'anime-catalog.js'

DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']
CELL_W, CELL_H = 80, 80
TARGET_H = 68  # Character height inside 80x80 cell; with bodyScale 0.68 -> ~46px on screen
PIVOT_X, PIVOT_Y = 40, 74
BODY_SCALE = 0.68

def load_pack_meta(pack_id):
    meta_file = OUT_DIR / f'{pack_id}.json'
    if not meta_file.exists():
        return {}
    data = json.loads(meta_file.read_text(encoding='utf-8'))
    return {c['id']: c for c in data.get('characters', [])}

def remove_white_bg_floodfill(im):
    """If the PNG has an opaque white/near-white background instead of alpha,
    flood-fill from the outer border only so white clothes/eyes inside outlines stay intact."""
    im = im.convert('RGBA')
    w, h = im.size
    pix = im.load()
    # Check corners; if already transparent, keep alpha as-is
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

def fit_cell(crop, max_w=72, max_h=TARGET_H):
    """Trim transparent margin, scale proportionally with NEAREST/LANCZOS, align feet to PIVOT_Y."""
    bb = crop.getbbox()
    cell = Image.new('RGBA', (CELL_W, CELL_H), (0, 0, 0, 0))
    if not bb:
        return cell
    sub = crop.crop(bb)
    sw, sh = sub.size
    scale = min(max_w / max(1, sw), max_h / max(1, sh))
    nw, nh = max(1, round(sw * scale)), max(1, round(sh * scale))
    resized = sub.resize((nw, nh), Image.Resampling.LANCZOS)
    # Crisp alpha threshold to avoid muddy semi-transparent halos
    r, g, b, a = resized.split()
    a = a.point(lambda v: 255 if v >= 120 else 0)
    resized = Image.merge('RGBA', (r, g, b, a))
    dx = PIVOT_X - nw // 2
    dy = PIVOT_Y - nh
    cell.alpha_composite(resized, (dx, dy))
    return cell

def tint_hurt(cell):
    tint = Image.new('RGBA', cell.size, (255, 110, 110, 255))
    tint.putalpha(cell.getchannel('A'))
    return Image.blend(cell, tint, 0.35)

def make_faint(cell):
    rot = cell.rotate(90, resample=Image.Resampling.NEAREST, expand=False, center=(PIVOT_X, PIVOT_Y - 12))
    out = Image.new('RGBA', cell.size, (0, 0, 0, 0))
    out.alpha_composite(rot, (0, 10))
    return out

def build_sheet(frames_by_row):
    cols = len(frames_by_row[0])
    sheet = Image.new('RGBA', (cols * CELL_W, 8 * CELL_H), (0, 0, 0, 0))
    for r, row in enumerate(frames_by_row):
        for c, im in enumerate(row):
            sheet.alpha_composite(im, (c * CELL_W, r * CELL_H))
    return sheet

def clip_meta(url, cols, fps, loop, events=None):
    return {
        'w': CELL_W,
        'h': CELL_H,
        'px': PIVOT_X,
        'py': PIVOT_Y,
        'directions': DIRS,
        'frames': cols,
        'fps': fps,
        'loop': loop,
        'pages': [{
            'url': url,
            'start': 0,
            'columns': cols,
            'width': cols * CELL_W,
            'height': 8 * CELL_H,
        }],
        'events': events or [],
        'combinedVfx': False,
    }

def process_character(pack_id, raw_path, meta_info):
    cid = raw_path.stem.lower().replace('_', '-').replace(' ', '-')
    im = remove_white_bg_floodfill(Image.open(raw_path))
    w, h = im.size
    cw, ch = w / 6.0, h / 8.0

    grid = []
    for r in range(8):
        row = []
        for c in range(6):
            box = (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
            row.append(fit_cell(im.crop(box)))
        grid.append(row)

    char_dir = OUT_DIR / pack_id / cid
    char_dir.mkdir(parents=True, exist_ok=True)

    idle_rows = [[row[0], row[1], row[0], row[1]] for row in grid]
    walk_rows = [[row[2], row[3], row[4], row[3]] for row in grid]
    attack_rows = [[row[0], row[5], row[5], row[1]] for row in grid]
    hurt_rows = [[tint_hurt(row[0]), tint_hurt(row[1]), row[0]] for row in grid]
    faint_rows = [[tint_hurt(row[0]), make_faint(row[0]), make_faint(row[0])] for row in grid]

    rel_base = f'assets/anime-packs/{pack_id}/{cid}'
    build_sheet(idle_rows).save(char_dir / 'idle-0.png')
    build_sheet(walk_rows).save(char_dir / 'walk-0.png')
    build_sheet(attack_rows).save(char_dir / 'attack-0.png')
    build_sheet(hurt_rows).save(char_dir / 'hurt-0.png')
    build_sheet(faint_rows).save(char_dir / 'faint-0.png')

    name = meta_info.get('name', cid.replace('-', ' ').title())
    role = meta_info.get('role', 'sword')
    aliases = meta_info.get('aliases', [])

    return cid, {
        'name': name,
        'pack': pack_id,
        'role': role,
        'aliases': aliases,
        'bodyScale': BODY_SCALE,
        'map': {
            'idle': 'idle',
            'walk': 'walk',
            'run': 'walk',
            'stance': 'idle',
            'attack': 'attack',
            'combo': 'attack',
            'jump_attack': 'attack',
            'bow': 'attack',
            'cast': 'attack',
            'hurt': 'hurt',
            'dodge': 'hurt',
            'faint': 'faint',
            'revive': 'idle',
            'victory': 'idle',
            'cheer': 'idle',
        },
        'clips': {
            'idle': clip_meta(f'{rel_base}/idle-0.png', 4, 4, True),
            'walk': clip_meta(f'{rel_base}/walk-0.png', 4, 8, True),
            'attack': clip_meta(f'{rel_base}/attack-0.png', 4, 8, False, [{'frame': 1, 'event': 'hit'}]),
            'hurt': clip_meta(f'{rel_base}/hurt-0.png', 3, 8, False),
            'faint': clip_meta(f'{rel_base}/faint-0.png', 3, 6, False),
        },
    }

def main():
    catalog = {}
    if RAW_DIR.exists():
        for pack_dir in sorted(p for p in RAW_DIR.iterdir() if p.is_dir()):
            pack_id = pack_dir.name.lower()
            meta = load_pack_meta(pack_id)
            for raw_png in sorted(pack_dir.glob('*.png')):
                cid, entry = process_character(pack_id, raw_png, meta.get(raw_png.stem.lower(), {}))
                catalog[cid] = entry
                print(f'Imported [{pack_id}] {cid} ({entry["name"]})')
    content = (
        "'use strict';\n"
        f"const ViewerAnimeCatalog = {json.dumps(catalog, separators=(',', ':'))};\n"
        "if (typeof module !== 'undefined') module.exports = ViewerAnimeCatalog;\n"
    )
    CATALOG_JS.write_text(content, encoding='utf-8')
    print(f'Wrote {CATALOG_JS.name} with {len(catalog)} character(s).')

if __name__ == '__main__':
    main()
