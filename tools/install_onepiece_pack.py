#!/usr/bin/env python3
"""Install the 16-character One Piece chibi pixel pack into Viewer Euy.

Reads the extracted Viewer-Euy-One-Piece-16-Asset-Pack.zip from:
  assets/anime-raw/onepiece-pack/extracted/
Generates:
  assets/anime-packs/onepiece/portraits.png (640x160, 8x2 of 80x80)
  assets/anime-packs/onepiece/<id>/<clip>-0.png (19 genuine 8-dir clips per character)
Updates:
  anime-catalog.js (preserving existing Naruto entries + adding 16 One Piece entries)
"""

import json
import re
from pathlib import Path
from PIL import Image

ROOT = Path("/home/veilhimmm/Projects/VIEWER-EUY")
SRC = ROOT / "assets/anime-raw/onepiece-pack/extracted"
OUT_PACK = ROOT / "assets/anime-packs/onepiece"
CATALOG_JS = ROOT / "anime-catalog.js"

DIRS = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]
# Mirror front-facing 4x4 poses when facing left (NW, W, SW) so skills/emotes match facing
LEFT_ROWS = {5, 6, 7}
CELL = 96  # Crisp 96x96 per frame (bodyScale 0.62 -> ~59px tall in overlay, matching ML & Naruto)

META = {
    "luffy":   {"name": "Monkey D. Luffy",      "gender": "male",   "role": "sword", "aliases": ["mugiwara", "monkeydluffy"],        "skill": "Gear Second: Red Hawk"},
    "zoro":    {"name": "Roronoa Zoro",         "gender": "male",   "role": "sword", "aliases": ["roronoazoro"],                     "skill": "Santoryu: Onigiri"},
    "nami":    {"name": "Nami",                 "gender": "female", "role": "magic", "aliases": ["catburglar"],                      "skill": "Zeus Thunderbolt Tempo"},
    "sanji":   {"name": "Vinsmoke Sanji",       "gender": "male",   "role": "sword", "aliases": ["vinsmokesanji", "blackleg"],       "skill": "Diable Jambe: Concasse"},
    "usopp":   {"name": "Usopp",                "gender": "male",   "role": "bow",   "aliases": ["sogeking", "godusopp"],            "skill": "Hissatsu: Firebird Star"},
    "chopper": {"name": "Tony Tony Chopper",    "gender": "male",   "role": "sword", "aliases": ["tonytonychopper"],                 "skill": "Rumble Ball: Monster Point"},
    "robin":   {"name": "Nico Robin",           "gender": "female", "role": "magic", "aliases": ["nicorobin"],                       "skill": "Mil Fleur: Gigantesco Mano"},
    "franky":  {"name": "Franky",               "gender": "male",   "role": "bow",   "aliases": ["cyborgfranky"],                    "skill": "Franky Radical Beam"},
    "brook":   {"name": "Brook",                "gender": "male",   "role": "sword", "aliases": ["soulking"],                        "skill": "Soul Solid: Hanauta Sancho"},
    "jinbe":   {"name": "Jinbe",                "gender": "male",   "role": "sword", "aliases": ["jinbei", "jimbei"],                "skill": "Fish-Man Karate: Vagabond Drill"},
    "ace":     {"name": "Portgas D. Ace",       "gender": "male",   "role": "magic", "aliases": ["portgasdace", "firefist"],         "skill": "Dai Enkai: Entei"},
    "law":     {"name": "Trafalgar Law",        "gender": "male",   "role": "sword", "aliases": ["trafalgarlaw", "trafalgardlaw"],   "skill": "ROOM: Gamma Knife"},
    "shanks":  {"name": "Red-Haired Shanks",    "gender": "male",   "role": "sword", "aliases": ["akagami", "redhairedshanks"],      "skill": "Divine Departure (Kamusari)"},
    "hancock": {"name": "Boa Hancock",          "gender": "female", "role": "magic", "aliases": ["boa", "boahancock"],               "skill": "Mero Mero Mellow"},
    "sabo":    {"name": "Sabo",                 "gender": "male",   "role": "sword", "aliases": ["chiefofstaff"],                    "skill": "Ryusoken: Fire Fist"},
    "mihawk":  {"name": "Dracule Mihawk",       "gender": "male",   "role": "sword", "aliases": ["draculemihawk", "hawkeye"],        "skill": "World's Strongest Slash"},
}

CLIP_MAP = {
    "idle": "idle",
    "walk": "walk",
    "run": "run",
    "stance": "stance",
    "chat": "chat",
    "dance": "dance",
    "wave": "wave",
    "jump": "jump",
    "cheer": "cheer",
    "clap": "clap",
    "spin": "spin",
    "sit": "sit",
    "sleep": "sleep",
    "panic": "panic",
    "hearts": "cheer",
    "gift": "gift",
    "coins": "gift",
    "peek": "wave",
    "levelup": "cheer",
    "victory": "cheer",
    "attack": "attack",
    "combo": "skill",
    "jump_attack": "skill",
    "bow": "attack",
    "cast": "skill",
    "skill": "skill",
    "hurt": "hurt",
    "dodge": "hurt",
    "faint": "faint",
    "revive": "cheer",
}


def resize_cell(img: Image.Image, size: int = CELL) -> Image.Image:
    if img.size == (size, size):
        return img.copy()
    return img.resize((size, size), Image.Resampling.LANCZOS)


def shift_cell(img: Image.Image, dx: int = 0, dy: int = 0) -> Image.Image:
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    # Clamp so sprite pixels don't get clipped at the top during jump
    bbox = img.getbbox()
    if bbox:
        if bbox[1] + dy < 0:
            dy = -bbox[1]
        if bbox[3] + dy > img.height:
            dy = img.height - bbox[3]
        if bbox[0] + dx < 0:
            dx = -bbox[0]
        if bbox[2] + dx > img.width:
            dx = img.width - bbox[2]
    out.paste(img, (dx, dy), img)
    return out


def mirror_cell(img: Image.Image) -> Image.Image:
    return img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)


def save_8dir_clip(rows_frames: list[list[Image.Image]], out_path: Path) -> tuple[int, int, int]:
    """Save an 8-row x N-col RGBA PNG sprite sheet."""
    assert len(rows_frames) == 8
    n_frames = len(rows_frames[0])
    w, h = CELL * n_frames, CELL * 8
    sheet = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for r in range(8):
        for c in range(n_frames):
            sheet.paste(rows_frames[r][c], (c * CELL, r * CELL), rows_frames[r][c])
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, optimize=True)
    return n_frames, w, h


def load_grid(path: Path, cols: int, rows: int) -> list[list[Image.Image]]:
    im = Image.open(path).convert("RGBA")
    cw = im.width // cols
    ch = im.height // rows
    grid = []
    for r in range(rows):
        row = []
        for c in range(cols):
            crop = im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
            row.append(resize_cell(crop, CELL))
        grid.append(row)
    return grid


def read_existing_catalog() -> dict:
    raw = CATALOG_JS.read_text(encoding="utf-8")
    m = re.search(r"const\s+ViewerAnimeCatalog\s*=\s*(\{.*\});", raw, re.S)
    if not m:
        raise RuntimeError("Could not parse ViewerAnimeCatalog from anime-catalog.js")
    return json.loads(m.group(1))


def write_catalog(data: dict) -> None:
    payload = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    js = (
        "'use strict';\n"
        f"const ViewerAnimeCatalog = {payload};\n"
        "if (typeof module !== 'undefined') module.exports = ViewerAnimeCatalog;\n"
    )
    CATALOG_JS.write_text(js, encoding="utf-8")


def main():
    manifest = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    catalog = read_existing_catalog()

    # Remove any stale onepiece entries before adding fresh ones
    for k in list(catalog.keys()):
        if catalog[k].get("pack") == "onepiece":
            del catalog[k]

    OUT_PACK.mkdir(parents=True, exist_ok=True)

    # Portraits sheet: 8 cols x 2 rows of 80x80 = 640x160
    p_cols = 8
    p_rows = (len(manifest["characters"]) + p_cols - 1) // p_cols
    portraits = Image.new("RGBA", (p_cols * 80, p_rows * 80), (0, 0, 0, 0))

    total_pngs = 0
    for idx, ch in enumerate(manifest["characters"]):
        cid = ch["id"]
        info = META[cid]
        c_src = SRC / "one-piece" / cid

        grid_a = load_grid(c_src / "sheets/sheet_8dir_6x8.png", 6, 8)
        grid_b = load_grid(c_src / "sheets/sheet_actions_4x4.png", 4, 4)

        pose_names = [
            "chat", "wave", "clap", "cheer",
            "dance_1", "dance_2", "gift", "jump",
            "sit", "sleep", "panic", "hurt",
            "stance", "faint", "ulti_charge", "ulti_release",
        ]
        poses = {pose_names[r * 4 + c]: grid_b[r][c] for r in range(4) for c in range(4)}

        # Paste 80x80 portrait into portraits.png
        port = Image.open(c_src / "portrait.png").convert("RGBA").resize((80, 80), Image.Resampling.LANCZOS)
        portraits.paste(port, ((idx % p_cols) * 80, (idx // p_cols) * 80), port)

        def pose_for_row(img: Image.Image, r: int) -> Image.Image:
            return mirror_cell(img) if r in LEFT_ROWS else img

        # Build 19 genuine 8-directional clip definitions
        clip_defs = [
            ("idle",   8,  True,  False, [],
             [[grid_a[r][0], grid_a[r][0], grid_a[r][1], grid_a[r][1]] for r in range(8)]),
            ("walk",   10, True,  False, [{"frame": 0, "event": "footstep"}, {"frame": 2, "event": "footstep"}],
             [[grid_a[r][2], grid_a[r][3], grid_a[r][4], grid_a[r][3]] for r in range(8)]),
            ("run",    15, True,  False, [{"frame": 0, "event": "footstep"}, {"frame": 2, "event": "footstep"}],
             [[shift_cell(grid_a[r][2], 0, -2), grid_a[r][3], shift_cell(grid_a[r][4], 0, -2), grid_a[r][3]] for r in range(8)]),
            ("attack", 14, False, True,  [{"frame": 1, "event": "anticipation"}, {"frame": 2, "event": "impact"}, {"frame": 5, "event": "recovery"}],
             [[grid_a[r][0], grid_a[r][1], grid_a[r][5], grid_a[r][5], grid_a[r][5], grid_a[r][0]] for r in range(8)]),
            ("skill",  12, False, True,  [{"frame": 1, "event": "anticipation"}, {"frame": 4, "event": "impact"}, {"frame": 7, "event": "recovery"}],
             [[pose_for_row(poses["stance"], r),
               pose_for_row(poses["ulti_charge"], r),
               shift_cell(pose_for_row(poses["ulti_charge"], r), 0, -2),
               pose_for_row(poses["ulti_charge"], r),
               pose_for_row(poses["ulti_release"], r),
               shift_cell(pose_for_row(poses["ulti_release"], r), 0, -2),
               pose_for_row(poses["ulti_release"], r),
               pose_for_row(poses["stance"], r)] for r in range(8)]),
            ("chat",   6,  True,  False, [],
             [[pose_for_row(poses["chat"], r), pose_for_row(poses["chat"], r), grid_a[0][0], pose_for_row(poses["chat"], r)] for r in range(8)]),
            ("wave",   8,  True,  False, [],
             [[grid_a[0][0], pose_for_row(poses["wave"], r), shift_cell(pose_for_row(poses["wave"], r), 0, -2), grid_a[0][0]] for r in range(8)]),
            ("clap",   10, True,  False, [],
             [[grid_a[0][0], pose_for_row(poses["clap"], r), grid_a[0][1], pose_for_row(poses["clap"], r)] for r in range(8)]),
            ("cheer",  10, True,  False, [],
             [[grid_a[0][0], pose_for_row(poses["cheer"], r), shift_cell(pose_for_row(poses["cheer"], r), 0, -3), grid_a[0][1]] for r in range(8)]),
            ("dance",  8,  True,  False, [],
             [[pose_for_row(poses["dance_1"], r), pose_for_row(poses["dance_2"], r),
               shift_cell(pose_for_row(poses["dance_1"], r), 0, -2), shift_cell(pose_for_row(poses["dance_2"], r), 0, -2)] for r in range(8)]),
            ("gift",   8,  True,  False, [],
             [[grid_a[0][0], pose_for_row(poses["gift"], r), shift_cell(pose_for_row(poses["gift"], r), 0, -2), pose_for_row(poses["gift"], r)] for r in range(8)]),
            ("jump",   12, False, False, [],
             [[grid_a[0][0],
               pose_for_row(poses["jump"], r),
               shift_cell(pose_for_row(poses["jump"], r), 0, -8),
               shift_cell(pose_for_row(poses["jump"], r), 0, -10),
               shift_cell(pose_for_row(poses["jump"], r), 0, -5),
               grid_a[0][1]] for r in range(8)]),
            ("spin",   14, True,  False, [],
             [[grid_a[(r + k) % 8][0] for k in range(8)] for r in range(8)]),
            ("sit",    4,  True,  False, [],
             [[pose_for_row(poses["sit"], r), pose_for_row(poses["sit"], r),
               shift_cell(pose_for_row(poses["sit"], r), 0, 1), pose_for_row(poses["sit"], r)] for r in range(8)]),
            ("sleep",  4,  True,  False, [],
             [[pose_for_row(poses["sleep"], r), pose_for_row(poses["sleep"], r),
               shift_cell(pose_for_row(poses["sleep"], r), 0, 1), pose_for_row(poses["sleep"], r)] for r in range(8)]),
            ("panic",  12, True,  False, [],
             [[shift_cell(pose_for_row(poses["panic"], r), -2, 0),
               shift_cell(pose_for_row(poses["panic"], r), 2, 0),
               shift_cell(pose_for_row(poses["panic"], r), -2, -1),
               shift_cell(pose_for_row(poses["panic"], r), 2, 0)] for r in range(8)]),
            ("hurt",   12, False, False, [],
             [[pose_for_row(poses["hurt"], r), shift_cell(pose_for_row(poses["hurt"], r), -2, 0),
               pose_for_row(poses["hurt"], r), grid_a[0][0]] for r in range(8)]),
            ("stance", 6,  True,  False, [],
             [[pose_for_row(poses["stance"], r), pose_for_row(poses["stance"], r),
               shift_cell(pose_for_row(poses["stance"], r), 0, 1), pose_for_row(poses["stance"], r)] for r in range(8)]),
            ("faint",  8,  False, False, [],
             [[pose_for_row(poses["hurt"], r), pose_for_row(poses["faint"], r),
               pose_for_row(poses["faint"], r), pose_for_row(poses["faint"], r)] for r in range(8)]),
        ]

        clips_json = {}
        for clip_name, fps, loop, combined_vfx, events, rows_frames in clip_defs:
            rel_url = f"assets/anime-packs/onepiece/{cid}/{clip_name}-0.png"
            n_frames, pw, ph = save_8dir_clip(rows_frames, ROOT / rel_url)
            total_pngs += 1
            clips_json[clip_name] = {
                "w": CELL,
                "h": CELL,
                "px": CELL // 2,
                "py": CELL - 5,
                "directions": DIRS,
                "frames": n_frames,
                "fps": fps,
                "loop": loop,
                "pages": [{
                    "url": rel_url,
                    "start": 0,
                    "columns": n_frames,
                    "width": pw,
                    "height": ph,
                }],
                "events": events,
                "combinedVfx": combined_vfx,
            }

        catalog[cid] = {
            "name": info["name"],
            "pack": "onepiece",
            "gender": info["gender"],
            "role": info["role"],
            "aliases": info["aliases"],
            "signatureSkill": info["skill"],
            "bodyScale": 0.62,
            "map": CLIP_MAP,
            "clips": clips_json,
        }
        print(f"[{idx + 1:02d}/16] Installed {info['name']} ({len(clip_defs)} clips)")

    portraits.save(OUT_PACK / "portraits.png", optimize=True)
    write_catalog(catalog)
    print(f"\nDONE! Installed 16 One Piece characters ({total_pngs} PNG clips + portraits.png {portraits.size}) into anime-catalog.js!")


if __name__ == "__main__":
    main()
