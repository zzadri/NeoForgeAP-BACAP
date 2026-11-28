"""Generate BACAP location data for the mod and the apworld from a BACAP zip.

Usage: python3 -I gen_bacap.py <bacap.zip> <mod_repo_root> <apworld_data_dir>

Single source of truth: IDs are 1000 + index of the advancement path sorted
alphabetically. They stay stable for one BACAP version; a BACAP update shifts
them, which invalidates seeds generated before it.
"""
import json
import sys
import zipfile
from pathlib import Path

PREFIX = "data/blazeandcave/advancement/"
FIRST_ID = 1000
VANILLA_NAMES_FILE = "locations.json"  # in apworld data dir

# BACAP twins of the mod's own advancements (same trigger), dropped to avoid two checks per action
DUPLICATES = {
    "farming/bake_bread", "animal/cow_tipper", "bacap/time_to_strike", "bacap/time_to_mine",
    "bacap/getting_wood", "mining/hot_topic", "enchanting/librarian", "enchanting/overkill",
    "adventure/overpowered", "farming/the_lie", "statistics/minecart_rider",
}


def text_of(t):
    if not t:
        return ""
    return t if isinstance(t, str) else t.get("translate") or t.get("text") or ""


def icon_of(display):
    i = display.get("icon")
    return i if isinstance(i, str) else (i or {}).get("id", "")


# tabs that reuse a vanilla root; the others have blazeandcave/<tab>/root
VANILLA_ROOTS = {"adventure": "adventure", "animal": "husbandry", "end": "end", "nether": "nether"}
TAB_ORDER = ["adventure", "animal", "biomes", "building", "challenges", "enchanting", "end", "farming",
             "mining", "monsters", "nether", "potion", "redstone", "statistics", "weaponry", "bacap"]


def main(zip_path, mod_root, ap_data):
    z = zipfile.ZipFile(zip_path)
    entries = []
    for name in sorted(z.namelist()):
        if not (name.startswith(PREFIX) and name.endswith(".json")):
            continue
        j = json.loads(z.read(name).decode("utf-8-sig"))
        d = j.get("display")
        # skip hidden helpers (technical) and tab roots (granted automatically)
        if not d or "background" in d:
            continue
        path = name[len(PREFIX):-len(".json")]
        if path.startswith("technical/") or path in DUPLICATES:  # technical = cheat detectors
            continue
        entries.append({
            "advancement": "blazeandcave:" + path,
            "path": path,
            "category": path.split("/")[0],
            "frame": d.get("frame", "task"),
            "title": text_of(d["title"]),
            "icon": icon_of(d),
            "desc": text_of(d.get("description")),
        })

    vanilla = set(json.loads((Path(ap_data) / VANILLA_NAMES_FILE).read_text())["all_locations"])
    counts = {}
    for e in entries:
        counts[e["title"]] = counts.get(e["title"], 0) + 1
    used = set(vanilla)
    for i, e in enumerate(entries):
        e["id"] = FIRST_ID + i
        name = e["title"]
        if counts[name] > 1 or name in vanilla:
            name = f"{name} ({e['category']})"
        while name in used:  # same title twice in one category
            name += "*"
        used.add(name)
        e["name"] = name

    # tree links for the options page: nearest ancestor that is a location of the same tab, else None (tab root).
    # The walk goes through advancements that are not locations (duplicates, technical, tab roots).
    parents = {}
    for name in z.namelist():
        if name.startswith(PREFIX) and name.endswith(".json"):
            p = json.loads(z.read(name).decode("utf-8-sig")).get("parent") or ""
            parents[name[len(PREFIX):-len(".json")]] = p[len("blazeandcave:"):] if p.startswith("blazeandcave:") else None
    by_path = {e["path"]: e for e in entries}
    for e in entries:
        p, hops = parents.get(e["path"]), 0
        while p is not None and p not in by_path and hops < 50:
            p, hops = parents.get(p), hops + 1
        e["parent"] = by_path[p]["name"] if p in by_path and by_path[p]["category"] == e["category"] else None

    # mod: one registry entry per location + id table
    out = Path(mod_root) / "src/main/resources"
    loc_dir = out / "data/aprandomizer/aprandomizer/archipelago_location/bacap"
    for e in entries:
        f = loc_dir / (e["path"] + ".json")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps({"type": "aprandomizer:advancement", "advancement": e["advancement"]}, indent=2))
    (out / "bacap_ids.json").write_text(json.dumps({"bacap/" + e["path"]: e["id"] for e in entries}, indent=1))

    # apworld
    (Path(ap_data) / "bacap.json").write_text(json.dumps(
        [{k: e[k] for k in ("id", "name", "category", "frame", "icon", "desc", "parent")} for e in entries],
        indent=1, ensure_ascii=False), encoding="utf-8")

    # tabs: title and icon come from each tab's root advancement
    tabs = []
    for tab in TAB_ORDER:
        root = (f"data/minecraft/advancement/{VANILLA_ROOTS[tab]}/root.json" if tab in VANILLA_ROOTS
                else f"{PREFIX}{tab}/root.json")
        d = json.loads(z.read(root).decode("utf-8-sig"))["display"]
        tabs.append({"id": tab, "title": text_of(d["title"]), "icon": icon_of(d)})
    (Path(ap_data) / "bacap_tabs.json").write_text(json.dumps(tabs, indent=1, ensure_ascii=False), encoding="utf-8")
    print(len(entries), "locations; renamed:", sum(1 for e in entries if e["name"] != e["title"]))


if __name__ == "__main__":
    main(*sys.argv[1:4])
