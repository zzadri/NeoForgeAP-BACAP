// Consistency checks for the options page. Run after tools/gen_site_data.py:
//   node tools/check_site.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { STRINGS, OPTION_FR, CHOICE_FR, LANGS } from "../site/i18n.js";
import { buildYaml } from "../site/yaml.js";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../site/${f}`, import.meta.url), "utf8"));
const data = read("options.json");
const iconIndex = read("icons.json");

// every language has the same UI keys
for (const lang of Object.keys(LANGS)) {
  assert.deepEqual(Object.keys(STRINGS[lang]).sort(), Object.keys(STRINGS.en).sort(), `UI keys differ in ${lang}`);
}
// every option and every choice is translated
for (const o of data.options) {
  assert.ok(OPTION_FR[o.key], `missing French text for option ${o.key}`);
  if (o.type === "choice") for (const c of o.choices) assert.ok(CHOICE_FR[o.key]?.[c], `missing French choice ${o.key}.${c}`);
}
// advancements: unique names, an icon, a known tab
const tabs = new Set(data.tabs.map((t) => t.id));
const names = new Set();
for (const a of data.advancements) {
  assert.ok(!names.has(a.name), `duplicate advancement ${a.name}`);
  names.add(a.name);
  assert.match(a.icon, /^minecraft:[a-z0-9_]+$/, `bad icon for ${a.name}`);
  assert.ok(tabs.has(a.tab), `unknown tab ${a.tab} for ${a.name}`);
}
// tree links: the parent exists, sits in the same tab, and the chain ends at a tab root without looping
const byName = new Map(data.advancements.map((a) => [a.name, a]));
for (const a of data.advancements) {
  let cur = a;
  for (let hops = 0; cur.parent !== null; hops++) {
    const p = byName.get(cur.parent);
    assert.ok(p, `unknown parent ${cur.parent} of ${a.name}`);
    assert.equal(p.tab, a.tab, `parent of ${a.name} is in another tab`);
    assert.ok(hops < 100, `parent loop at ${a.name}`);
    cur = p;
  }
}
for (const t of data.tabs) assert.match(t.icon, /^minecraft:[a-z0-9_]+$/, `bad tab icon ${t.id}`);
// the excluded-advancements option accepts exactly the advancement names
const excluded = data.options.find((o) => o.key === "bacap_excluded");
assert.deepEqual([...excluded.values].sort(), [...names].sort());
// most icons have an image; the rest get a neutral square
const used = new Set([...data.advancements.map((a) => a.icon), ...data.tabs.map((t) => t.icon)]);
const found = [...used].filter((i) => iconIndex.icons[i]).length;
assert.ok(found / used.size >= 0.85, `only ${found} of ${used.size} icons have an image, rerun tools/gen_icon_index.py`);
// the YAML builds
assert.match(buildYaml({ game: data.game, options: data.options, values: {}, name: "", description: "" }), /^game: Minecraft$/m);

console.log(`ok: ${data.options.length} options, ${data.advancements.length} advancements, ${data.tabs.length} tabs, ${found}/${used.size} icons with an image`);
