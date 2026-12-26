#!/usr/bin/env python3
"""
Install Clean 2D Chibi Anime V2 (16 Frames x 8 Directions) asset packs into
Viewer Euy while preserving existing assets for any pack or character that
does not yet have a V2 upgrade.

Usage:
    python3 tools/install_anime_v2_packs.py
"""

from __future__ import annotations

import json
import os
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
V2_ROOT = ROOT / "assets" / "anime-raw" / "v2-packs"
PACKS_DIR = ROOT / "assets" / "anime-packs"
CATALOG_PATH = ROOT / "anime-catalog.js"

CATALOG_PREFIX = "'use strict';\nconst ViewerAnimeCatalog = "
CATALOG_SUFFIX = ";\nif (typeof module !== 'undefined') module.exports = ViewerAnimeCatalog;\n"

DIRECTIONS = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]

# Clip metadata for 16-frame x 8-direction (1536x768, 96x96 per frame) V2 clips
V2_CLIP_SPECS = {
    "idle":   {"fps": 12, "loop": True,  "events": [], "combinedVfx": False},
    "walk":   {"fps": 16, "loop": True,  "events": [{"frame": 0, "event": "footstep"}, {"frame": 8, "event": "footstep"}], "combinedVfx": False},
    "run":    {"fps": 20, "loop": True,  "events": [{"frame": 0, "event": "footstep"}, {"frame": 8, "event": "footstep"}], "combinedVfx": False},
    "attack": {"fps": 20, "loop": False, "events": [{"frame": 3, "event": "anticipation"}, {"frame": 7, "event": "impact"}, {"frame": 13, "event": "recovery"}], "combinedVfx": True},
    "skill":  {"fps": 18, "loop": False, "events": [{"frame": 3, "event": "anticipation"}, {"frame": 8, "event": "impact"}, {"frame": 14, "event": "recovery"}], "combinedVfx": True},
    "chat":   {"fps": 12, "loop": True,  "events": [], "combinedVfx": False},
    "wave":   {"fps": 14, "loop": True,  "events": [], "combinedVfx": False},
    "clap":   {"fps": 16, "loop": True,  "events": [], "combinedVfx": False},
    "cheer":  {"fps": 16, "loop": True,  "events": [], "combinedVfx": False},
    "dance":  {"fps": 14, "loop": True,  "events": [], "combinedVfx": False},
    "gift":   {"fps": 14, "loop": True,  "events": [], "combinedVfx": False},
    "jump":   {"fps": 18, "loop": False, "events": [], "combinedVfx": False},
    "spin":   {"fps": 20, "loop": True,  "events": [], "combinedVfx": False},
    "sit":    {"fps": 10, "loop": True,  "events": [], "combinedVfx": False},
    "sleep":  {"fps": 10, "loop": True,  "events": [], "combinedVfx": False},
    "panic":  {"fps": 18, "loop": True,  "events": [], "combinedVfx": False},
    "hurt":   {"fps": 18, "loop": False, "events": [], "combinedVfx": False},
    "stance": {"fps": 12, "loop": True,  "events": [], "combinedVfx": False},
    "faint":  {"fps": 16, "loop": False, "events": [], "combinedVfx": False},
}

PACK_SOURCES = [
    {
        "pack_id": "jjk",
        "src_dir": V2_ROOT / "jjk-v2" / "jujutsu-kaisen",
        "id_aliases": {},
    },
    {
        "pack_id": "kny",
        "src_dir": V2_ROOT / "kny-v2" / "kimetsu-no-yaiba",
        "id_aliases": {},
    },
    {
        "pack_id": "naruto",
        "src_dir": V2_ROOT / "naruto-v2" / "naruto",
        "id_aliases": {"rock_lee": "rock-lee"},
    },
    {
        "pack_id": "onepiece",
        "src_dir": V2_ROOT / "onepiece-v2" / "onepiece",
        "id_aliases": {"boa_hancock": "hancock"},
    },
]


def load_catalog() -> dict:
    raw = CATALOG_PATH.read_text(encoding="utf-8")
    if not raw.startswith(CATALOG_PREFIX) or not raw.endswith(CATALOG_SUFFIX):
        raise RuntimeError("Unexpected anime-catalog.js wrapper format")
    return json.loads(raw[len(CATALOG_PREFIX):-len(CATALOG_SUFFIX)])


def save_catalog(catalog: dict) -> None:
    payload = json.dumps(catalog, ensure_ascii=False, separators=(",", ":"))
    CATALOG_PATH.write_text(f"{CATALOG_PREFIX}{payload}{CATALOG_SUFFIX}", encoding="utf-8")


def build_v2_clips(pack_id: str, catalog_id: str) -> dict:
    clips = {}
    for clip_name, spec in V2_CLIP_SPECS.items():
        clips[clip_name] = {
            "w": 96,
            "h": 96,
            "px": 48,
            "py": 91,
            "directions": list(DIRECTIONS),
            "frames": 16,
            "fps": spec["fps"],
            "loop": spec["loop"],
            "pages": [
                {
                    "url": f"assets/anime-packs/{pack_id}/{catalog_id}/{clip_name}-0.png",
                    "start": 0,
                    "columns": 16,
                    "width": 1536,
                    "height": 768,
                }
            ],
            "events": list(spec["events"]),
            "combinedVfx": spec["combinedVfx"],
        }
    return clips


def main() -> None:
    catalog = load_catalog()
    total_upgraded = 0
    total_kept = 0
    bonus_chars = []

    for cfg in PACK_SOURCES:
        pack_id = cfg["pack_id"]
        src_dir: Path = cfg["src_dir"]
        aliases: dict[str, str] = cfg["id_aliases"]

        if not src_dir.is_dir():
            print(f"[SKIP] {pack_id}: source directory not found: {src_dir}")
            continue

        # Exact ordered list of catalog IDs for this pack (determines portraits.png tile index)
        pack_ids = [cid for cid, entry in catalog.items() if entry.get("pack") == pack_id]
        pack_id_to_idx = {cid: idx for idx, cid in enumerate(pack_ids)}

        # Map available V2 character folders -> catalog IDs
        v2_dirs = sorted(p for p in src_dir.iterdir() if p.is_dir())
        matched = []
        for cdir in v2_dirs:
            raw_id = cdir.name
            cid = aliases.get(raw_id, raw_id)
            if cid in pack_id_to_idx:
                matched.append((cid, cdir))
            else:
                bonus_chars.append(f"{pack_id}/{raw_id}")

        # Open existing portraits.png so non-V2 character tiles stay intact
        portraits_path = PACKS_DIR / pack_id / "portraits.png"
        portraits_img = Image.open(portraits_path).convert("RGBA")
        pw, ph = portraits_img.size
        tile_w, tile_h = 80, 80
        cols = pw // tile_w

        for cid, cdir in matched:
            dest_char_dir = PACKS_DIR / pack_id / cid
            dest_char_dir.mkdir(parents=True, exist_ok=True)

            # Copy all 19 V2 clip PNGs
            clips_src = cdir / "clips"
            for clip_name in V2_CLIP_SPECS:
                src_png = clips_src / f"{clip_name}.png"
                if not src_png.is_file():
                    raise FileNotFoundError(f"Missing V2 clip: {src_png}")
                dst_png = dest_char_dir / f"{clip_name}-0.png"
                shutil.copy2(src_png, dst_png)

            # Patch portrait tile at exact catalog pack index
            portrait_src = cdir / "portrait.png"
            if portrait_src.is_file():
                idx = pack_id_to_idx[cid]
                col = idx % cols
                row = idx // cols
                tile = Image.open(portrait_src).convert("RGBA").resize(
                    (tile_w, tile_h), Image.Resampling.LANCZOS
                )
                # Clear existing tile slot cleanly before pasting new transparent portrait
                portraits_img.paste((0, 0, 0, 0), (col * tile_w, row * tile_h, (col + 1) * tile_w, (row + 1) * tile_h))
                portraits_img.paste(tile, (col * tile_w, row * tile_h), tile)

            # Update catalog entry in place, preserving name, pack, gender, role, aliases, signatureSkill, and map
            entry = catalog[cid]
            entry["smooth"] = True
            entry["bodyScale"] = 0.62
            entry["clips"] = build_v2_clips(pack_id, cid)

        portraits_img.save(portraits_path, format="PNG", optimize=True)

        upgraded_count = len(matched)
        kept_count = len(pack_ids) - upgraded_count
        total_upgraded += upgraded_count
        total_kept += kept_count
        print(f"[OK] {pack_id:8s}: upgraded {upgraded_count:2d}/{len(pack_ids):2d} to V2 (16F x 8-Dir), kept {kept_count:2d} existing | portraits.png {pw}x{ph}")

    # Count untouched packs (e.g., aot)
    touched_packs = {cfg["pack_id"] for cfg in PACK_SOURCES}
    for pack_id in sorted({e.get("pack") for e in catalog.values()} - touched_packs):
        cnt = sum(1 for e in catalog.values() if e.get("pack") == pack_id)
        total_kept += cnt
        print(f"[KEEP] {pack_id:6s}: kept all {cnt:2d}/{cnt:2d} existing (no V2 pack yet)")

    save_catalog(catalog)
    print(f"\nDONE! Total upgraded to V2: {total_upgraded}, kept existing: {total_kept}, grand total: {len(catalog)}")
    if bonus_chars:
        print(f"Bonus V2 chars kept in assets/anime-raw/v2-packs/ (not in current catalog): {', '.join(bonus_chars)}")


if __name__ == "__main__":
    main()
