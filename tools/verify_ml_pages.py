"""Validate the installed Viewer Euy hero pages using Pillow only."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets/ml-heroes"
DIRS = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]


def check():
    roster = json.loads((ASSETS / "catalog.json").read_text())
    reports = {h["hero"]: h for h in json.loads((ROOT / "ml-asset-qa.json").read_text())}
    assert set(reports) == set(roster)
    count = cells = effects = 0
    urls = set()
    blanks = []
    for hero, h in roster.items():
        total = 0
        assert set(h["map"].values()) <= set(h["clips"])
        for key, clip in h["clips"].items():
            assert clip["directions"] == DIRS and clip["fps"] > 0, (hero, key)
            w, height = clip["w"], clip["h"]
            start = 0
            count += 1
            effects += int(clip["combinedVfx"])
            for p in clip["pages"]:
                cols = p["columns"]
                assert p["start"] == start and cols > 0, (hero, key, start)
                assert p["url"] == f"assets/ml-heroes/{hero}/{key}-{start}.png"
                assert p["url"] not in urls
                urls.add(p["url"])
                with Image.open(ROOT / p["url"]) as image:
                    assert image.format == "PNG" and image.mode == "RGBA"
                    assert image.size == (p["width"], p["height"]) == (cols*w, height*8)
                    assert max(image.size) <= 2048
                    alpha = image.getchannel("A")
                    for row in range(8):
                        for col in range(cols):
                            box = (col*w, row*height, (col+1)*w, (row+1)*height)
                            if not alpha.crop(box).getbbox():
                                blanks.append((hero, key, row, start+col))
                start += cols
            assert start == clip["frames"], (hero, key)
            total += start * 8
        assert total == reports[hero]["frameCells"]
        cells += total
    with Image.open(ASSETS / "portraits.png") as sheet:
        for i, h in enumerate(roster.values()):
            a = h["clips"]["idle"]
            x, y = i % 9 * 160, i // 9 * 160
            with Image.open(ROOT / a["pages"][0]["url"]) as source:
                original = source.crop((0, 0, a["w"], a["h"]))
                tile = sheet.crop((x, y, x + a["w"], y + a["h"]))
                assert original.tobytes() == tile.tobytes()
    assert not blanks, (len(blanks), blanks[:10])
    assert urls == {f.relative_to(ROOT).as_posix() for f in ASSETS.glob("*/*.png")}
    print(json.dumps(dict(heroes=len(roster), added=sum(h.get("batch")=="local2" for h in roster.values()),
                          clips=count, cells=cells, pages=len(urls), combinedVfx=effects,
                          empty=len(blanks)), indent=2))


if __name__ == "__main__":
    check()
