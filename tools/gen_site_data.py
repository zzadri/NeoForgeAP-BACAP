"""Extract the Minecraft apworld options into site/options.json for the YAML generator page.

Usage: python3 -I gen_site_data.py <repo root>

Reads apworld/minecraft/Options.py with ast (it cannot be imported without Archipelago)
and apworld/minecraft/data/bacap.json for the BACAP advancement names.
"""
import ast
import inspect
import json
import re
import sys
from pathlib import Path

# DeathLink is defined by Archipelago itself, not in Options.py
EXTERNAL = {
    "DeathLink": {"type": "toggle", "default": False, "name": "Death Link",
                  "doc": "When a player with Death Link dies, every other player with it enabled dies too."},
}
# options the page cannot edit
SKIPPED = {"plando_connections", "starting_items"}
GROUPS = {
    "include_bacap": "BACAP", "bacap_statistics": "BACAP", "bacap_super_challenges": "BACAP",
    "bacap_progression": "BACAP", "bacap_excluded": "BACAP",
    "advancement_goal": "Goal", "required_bosses": "Goal", "egg_shards_required": "Goal", "egg_shards_available": "Goal",
    "shuffle_structures": "World", "structure_compasses": "World", "combat_difficulty": "World",
    "include_hard_advancements": "Advancements", "include_unreasonable_advancements": "Advancements",
    "include_postgame_advancements": "Advancements",
}


def evaluate(node, bacap):
    # shortcut: only literals and len(bacap_info) appear in Options.py, extend if that changes
    return eval(compile(ast.Expression(node), "Options.py", "eval"),
                {"__builtins__": {}}, {"len": len, "bacap_info": bacap})


def class_attrs(cls, bacap):
    # single newlines come from wrapping in the source, paragraph breaks stay
    doc = re.sub(r"(?<!\n)\n(?!\n)", " ", inspect.cleandoc(ast.get_docstring(cls) or ""))
    attrs = {"doc": doc}
    for stmt in cls.body:
        if isinstance(stmt, ast.Assign) and isinstance(stmt.targets[0], ast.Name):
            name = stmt.targets[0].id
            if name == "valid_keys":
                attrs[name] = sorted(e["name"] for e in bacap)
            else:
                attrs[name] = evaluate(stmt.value, bacap)
    return attrs


def main(root):
    root = Path(root)
    bacap = json.loads((root / "apworld/minecraft/data/bacap.json").read_text(encoding="utf-8"))
    tree = ast.parse((root / "apworld/minecraft/Options.py").read_text(encoding="utf-8"))
    classes = {n.name: n for n in tree.body if isinstance(n, ast.ClassDef)}
    fields = [(s.target.id, s.annotation.id) for s in classes["MinecraftOptions"].body
              if isinstance(s, ast.AnnAssign)]

    options = []
    for field, cls_name in fields:
        if field in SKIPPED:
            continue
        if cls_name in EXTERNAL:
            e = EXTERNAL[cls_name]
            options.append({"key": field, "label": e["name"], "type": e["type"], "default": e["default"],
                            "doc": e["doc"], "group": GROUPS.get(field, "Other")})
            continue
        cls = classes[cls_name]
        base = cls.bases[0].id
        a = class_attrs(cls, bacap)
        o = {"key": field, "label": a["display_name"], "doc": a["doc"], "group": GROUPS.get(field, "Other")}
        if base in ("Toggle", "DefaultOnToggle"):
            o.update(type="toggle", default=base == "DefaultOnToggle")
        elif base == "Range":
            o.update(type="range", min=a["range_start"], max=a["range_end"], default=a["default"])
        elif base == "Choice":
            choices = {k[len("option_"):]: v for k, v in a.items() if k.startswith("option_")}
            o.update(type="choice", choices=list(choices),
                     default=next(k for k, v in choices.items() if v == a["default"]))
        elif base == "OptionSet":
            o.update(type="set", default=[], values=a["valid_keys"])
        else:
            raise SystemExit(f"unsupported option type {base} for {field}")
        options.append(o)

    tabs = json.loads((root / "apworld/minecraft/data/bacap_tabs.json").read_text(encoding="utf-8"))
    advancements = [{"name": e["name"], "tab": e["category"], "frame": e["frame"], "icon": e["icon"], "desc": e["desc"],
                     "parent": e["parent"]}
                    for e in bacap]
    out = root / "site/options.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"game": "Minecraft", "options": options, "tabs": tabs, "advancements": advancements},
                              ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(options), "options ->", out)


if __name__ == "__main__":
    main(sys.argv[1])
