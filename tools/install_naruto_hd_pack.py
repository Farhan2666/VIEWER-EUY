#!/usr/bin/env python3
"""Install the 29-character Naruto HD 2-Bone IK pack into Viewer Euy.

Reads extracted Viewer-Euy-Naruto-HD-IK-Complete-29chars.zip from:
  assets/anime-raw/naruto-hd-ik/extracted/
Replaces:
  assets/anime-packs/naruto/<id>/*.png (for all 29 characters; preserves rock-lee)
  assets/anime-packs/naruto/portraits.png (800x240, 10x3 grid of 80x80)
Updates:
  anime-catalog.js (sets smooth: true, bodyScale: 0.48, and 15 HD clips per character)
"""
import copy
import json
import re
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path("/home/veilhimmm/Projects/VIEWER-EUY")
SRC = ROOT / "assets/anime-raw/naruto-hd-ik/extracted"
OUT_PACK = ROOT / "assets/anime-packs/naruto"
CATALOG_JS = ROOT / "anime-catalog.js"

EXTRA_CLIP_ALIASES = {
    "wave": "cheer",
    "spin": "dance",
    "sit": "sleep",
    "panic": "hurt",
}


def main():
    manifest = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    by_id = {ch["id"]: ch for ch in manifest["characters"]}
    print(f"Loaded HD manifest: {len(by_id)} characters")

    # Parse existing anime-catalog.js
    js_text = CATALOG_JS.read_text(encoding="utf-8")
    m = re.search(r"const ViewerAnimeCatalog\s*=\s*(\{.*\});", js_text, flags=re.S)
    assert m, "Could not parse ViewerAnimeCatalog in anime-catalog.js"
    catalog = json.loads(m.group(1))

    # Preserve existing portraits.png (800x240) so rock-lee's portrait stays intact
    portraits_path = OUT_PACK / "portraits.png"
    portraits_img = Image.open(portraits_path).convert("RGBA")
    assert portraits_img.size == (800, 240), f"Unexpected portraits.png size: {portraits_img.size}"

    naruto_ids = [cid for cid, entry in catalog.items() if entry.get("pack") == "naruto"]
    print(f"Naruto entries in catalog: {len(naruto_ids)}")

    updated = 0
    for idx, cid in enumerate(naruto_ids):
        if cid not in by_id:
            print(f"  [keep existing] {cid}")
            continue

        hd = by_id[cid]
        src_char_dir = SRC / "naruto_hd" / cid
        dst_char_dir = OUT_PACK / cid
        if dst_char_dir.exists():
            shutil.rmtree(dst_char_dir)
        dst_char_dir.mkdir(parents=True, exist_ok=True)

        # Copy all 11 HD clip sheets + portrait.png
        for png in sorted(src_char_dir.glob("*.png")):
            shutil.copy2(png, dst_char_dir / png.name)

        # Paste 80x80 portrait into portraits.png slot
        port = Image.open(src_char_dir / "portrait.png").convert("RGBA")
        if port.size != (80, 80):
            port = port.resize((80, 80), Image.Resampling.LANCZOS)
        col, row = idx % 10, idx // 10
        # Clear slot before pasting
        portraits_img.paste((0, 0, 0, 0), (col * 80, row * 80, (col + 1) * 80, (row + 1) * 80))
        portraits_img.paste(port, (col * 80, row * 80), port)

        # Build updated clips dict (11 native HD + 4 aliased emote clips = 15 clips)
        new_clips = {}
        for clip_name, cmeta in hd["clips"].items():
            cm = copy.deepcopy(cmeta)
            for pg in cm["pages"]:
                pg["url"] = f"assets/anime-packs/naruto/{cid}/{clip_name}-0.png"
            new_clips[clip_name] = cm

        for alias_name, target_name in EXTRA_CLIP_ALIASES.items():
            new_clips[alias_name] = copy.deepcopy(new_clips[target_name])

        entry = catalog[cid]
        entry["smooth"] = True
        entry["bodyScale"] = 0.48
        entry["clips"] = new_clips
        updated += 1

    portraits_img.save(portraits_path, optimize=True)

    # Write back anime-catalog.js preserving exact wrapper format
    new_json = json.dumps(catalog, separators=(",", ":"), ensure_ascii=False)
    new_js = js_text[:m.start(1)] + new_json + js_text[m.end(1):]
    CATALOG_JS.write_text(new_js, encoding="utf-8")

    print(f"Installed {updated}/30 Naruto HD 2-Bone IK characters + updated portraits.png & anime-catalog.js!")


if __name__ == "__main__":
    main()
