"""Build site/icons.json: for each advancement and tab icon, the exact image to load.

Usage: python3 -I gen_icon_index.py <repo root>

Needs network access (GitHub API, 4 requests). The images are not stored in this repository: the page loads them from
PrismarineJS/minecraft-assets (Mojang textures). An icon with no match is left out and the page draws a neutral square.
Run it again when icons change (new BACAP version, new Minecraft version).
"""
import json
import sys
import urllib.request
from pathlib import Path

VERSION = "26.1"  # newest texture set in PrismarineJS/minecraft-assets at the time of writing
REPO = "PrismarineJS/minecraft-assets"
# icons used by the side menu in site/app.js
MENU = ["name_tag", "knowledge_book", "enchanted_book", "nether_star", "filled_map", "diamond_pickaxe", "redstone"]


def api(path):
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}", headers={"User-Agent": "icon-index"})
    return json.load(urllib.request.urlopen(req))


def pngs(folder):
    """Names of the png files in data/<version>/<folder>. Walks the git tree, which has no 1000 entries limit."""
    parent = api(f"contents/data/{VERSION}")
    sha = next(e["sha"] for e in parent if e["name"] == folder)
    return {t["path"][:-4] for t in api(f"git/trees/{sha}")["tree"] if t["path"].endswith(".png")}


def candidates(name):
    names = [name] + ([name[len("waxed_"):]] if name.startswith("waxed_") else [])  # waxed copper looks like copper
    for n in names:
        yield "items", n
        for suffix in ("", "_top", "_front", "_side"):  # a block texture stands in when there is no item icon
            yield "blocks", n + suffix


def main(root):
    root = Path(root)
    bacap = json.loads((root / "apworld/minecraft/data/bacap.json").read_text(encoding="utf-8"))
    tabs = json.loads((root / "apworld/minecraft/data/bacap_tabs.json").read_text(encoding="utf-8"))
    wanted = {e["icon"] for e in bacap} | {t["icon"] for t in tabs} | {f"minecraft:{m}" for m in MENU}
    have = {"items": pngs("items"), "blocks": pngs("blocks")}
    icons = {}
    for icon in sorted(wanted):
        name = icon.split(":", 1)[1]
        for kind, n in candidates(name):
            if n in have[kind]:
                icons[icon] = f"{kind}/{n}"
                break
    out = root / "site/icons.json"
    out.write_text(json.dumps({
        "base": f"https://raw.githubusercontent.com/{REPO}/master/data/{VERSION}", "icons": icons,
    }, indent=0), encoding="utf-8")
    print(f"{len(icons)} of {len(wanted)} icons found ->", out)


if __name__ == "__main__":
    main(sys.argv[1])
