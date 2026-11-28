import { buildYaml } from "./yaml.js";
import { LANGS, makeT, optionText, choiceLabel } from "./i18n.js";

// Item icons come from the PrismarineJS minecraft-assets repository (Mojang textures, hotlinked, not stored here).
// icons.json, built by tools/gen_icon_index.py, says which image each icon uses.
const SECTIONS = ["start", "BACAP", "picker", "Goal", "World", "Advancements", "Other"];
const NAV_ICON = {
  start: "name_tag", BACAP: "knowledge_book", picker: "enchanted_book", Goal: "nether_star",
  World: "filled_map", Advancements: "diamond_pickaxe", Other: "redstone",
};
const PRESETS = {
  preset_vanilla: { include_bacap: false },
  preset_bacap: { include_bacap: true },
  preset_all: { include_bacap: true, bacap_super_challenges: true },
  preset_test: { include_bacap: true, advancement_goal: 5, required_bosses: "none" },
};
// tree geometry, in px
const COLW = 118, ROWH = 108, ICON = 52, PAD = 14;
const SVG = "http://www.w3.org/2000/svg";

const state = { values: {}, lang: "en", name: "Player", description: "", section: "start", acknowledged: false };
let data;
let icons;
let t;
const refreshers = []; // called after any option change

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const opt = (key) => data.options.find((o) => o.key === key);
const val = (key) => (key in state.values ? state.values[key] : opt(key).default);

function pickLang() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  const saved = localStorage.getItem("lang");
  const guess = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
  return [fromUrl, saved, guess].find((l) => l in LANGS);
}

/* ---------- state, summary, persistence ---------- */

function setValue(key, v) {
  state.values[key] = v;
  refresh();
}

function yamlText() {
  return buildYaml({
    game: data.game, name: state.name.trim(), description: state.description.trim(),
    options: data.options, values: state.values,
  });
}

function refresh() {
  $("#output").textContent = yamlText();
  refreshers.forEach((fn) => fn());
  updateSummary();
  save();
}

// Locations in the generated game. Vanilla ones are the goal maximum minus the BACAP list.
function counts() {
  const vanilla = opt("advancement_goal").max - data.advancements.length;
  const removed = new Set(val("bacap_excluded"));
  const bacap = val("include_bacap")
    ? data.advancements.filter((a) => !removed.has(a.name) && !offReason(a)).length : 0;
  return { vanilla, bacap, total: vanilla + bacap };
}

function updateSummary() {
  const { vanilla, bacap, total } = counts();
  const goal = val("advancement_goal");
  $("#sumtext").textContent = val("include_bacap")
    ? t("summary", { vanilla, bacap, total, goal })
    : t("summary_vanilla_only", { vanilla, goal });
  // a goal above the location count makes generation fail ("Game appears as unbeatable")
  $("#goalwarn").hidden = goal <= total;
  $("#goalmsg").textContent = t("goal_warn", { goal, total });
  $("#goalfix").textContent = t("goal_fix", { total });
}

function save() {
  try {
    localStorage.setItem("opts", JSON.stringify({
      values: state.values, name: state.name, description: state.description,
    }));
  } catch { /* storage unavailable, nothing to keep */ }
}

// Restores saved choices, dropping anything the current options no longer accept.
function load() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem("opts") || "null"); } catch { return; }
  if (!saved || typeof saved.values !== "object") return;
  for (const o of data.options) {
    const v = saved.values[o.key];
    if (v === undefined) continue;
    if (o.type === "toggle" && typeof v === "boolean") state.values[o.key] = v;
    else if (o.type === "range" && Number.isInteger(v) && v >= o.min && v <= o.max) state.values[o.key] = v;
    else if (o.type === "choice" && o.choices.includes(v)) state.values[o.key] = v;
    else if (o.type === "set" && Array.isArray(v)) state.values[o.key] = v.filter((x) => o.values.includes(x));
  }
  if (typeof saved.name === "string") state.name = saved.name.slice(0, 16);
  if (typeof saved.description === "string") state.description = saved.description;
}

/* ---------- plain controls ---------- */

function control(o) {
  const id = `opt-${o.key}`;
  const { label, doc } = optionText(state.lang, o);
  const field = el("div", { className: "field" });
  field.dataset.key = o.key;

  if (o.type === "toggle") {
    const box = el("input", { type: "checkbox", id, checked: val(o.key) });
    box.addEventListener("change", () => setValue(o.key, box.checked));
    field.append(el("label", { className: "check", htmlFor: id }, box, label));
  } else if (o.type === "range") {
    const num = el("input", { type: "number", id, min: o.min, max: o.max, value: val(o.key) });
    const slider = el("input", { type: "range", min: o.min, max: o.max, value: val(o.key), tabIndex: -1 });
    slider.setAttribute("aria-hidden", "true");
    const apply = (raw) => {
      const n = Math.min(o.max, Math.max(o.min, Math.round(Number(raw))));
      if (raw === "" || !Number.isFinite(n)) return;
      num.value = slider.value = n;
      setValue(o.key, n);
    };
    num.addEventListener("input", () => apply(num.value));
    slider.addEventListener("input", () => apply(slider.value));
    field.append(
      el("label", { htmlFor: id, textContent: label }),
      el("div", { className: "rangebox" }, slider, num),
      el("span", { className: "hint inline", textContent: t("range_hint", { min: o.min, max: o.max }) }),
    );
  } else if (o.type === "choice") {
    const sel = el("select", { id }, ...o.choices.map((c) => el("option", { value: c, textContent: choiceLabel(state.lang, o, c) })));
    sel.value = val(o.key);
    sel.addEventListener("change", () => setValue(o.key, sel.value));
    field.append(el("label", { htmlFor: id, textContent: label }), sel);
  } else if (o.type === "set") {
    field.append(el("span", { className: "label", id: `${id}-label`, textContent: label }), picker(o, id));
    return field;
  }
  if (doc) field.append(el("p", { className: "hint", textContent: doc }));
  return field;
}

/* ---------- advancement picker: tabs, tree with links, tiles ---------- */

// Neutral square for an icon with no image, rather than a letter that means nothing.
const placeholder = (cls) => el("span", { className: `fb ${cls}`, ariaHidden: "true" });

function iconImg(id, cls = "") {
  const path = icons.icons[id];
  if (!path) return placeholder(cls);
  const img = el("img", { className: cls, alt: "", loading: "lazy", decoding: "async", width: 32, height: 32, src: `${icons.base}/${path}.png` });
  img.addEventListener("error", () => img.replaceWith(placeholder(cls)));
  return img;
}

// shortcut: same rules as create_bacap_locations in apworld/minecraft/__init__.py, keep them in sync
function offReason(a) {
  if (a.tab === "statistics" && !val("bacap_statistics")) return "tab_off_stats";
  if (isUnreasonable(a) && !val("bacap_super_challenges")) return "tab_off_super";
  return null;
}

// The Super Challenges tab and the milestone that depends on it
const isUnreasonable = (a) => a.tab === "challenges" || a.name === "Super Challenges Milestone";

const layouts = new Map();
// Tidy tree like the game: depth is the column, each leaf takes the next row, a parent sits between its children.
function layoutFor(tab) {
  if (layouts.has(tab)) return layouts.get(tab);
  const list = data.advancements.filter((a) => a.tab === tab);
  const names = new Set(list.map((a) => a.name));
  const kids = new Map(list.map((a) => [a.name, []]));
  const top = [];
  for (const a of list) (a.parent && names.has(a.parent) ? kids.get(a.parent) : top).push(a);
  const pos = new Map();
  let row = 0;
  const place = (a, depth) => {
    const c = kids.get(a.name);
    if (!c.length) { pos.set(a.name, { x: depth, y: row++ }); return; }
    c.forEach((k) => place(k, depth + 1));
    const ys = c.map((k) => pos.get(k.name).y);
    pos.set(a.name, { x: depth, y: (Math.min(...ys) + Math.max(...ys)) / 2 });
  };
  top.forEach((a) => place(a, 1));
  const topYs = top.map((a) => pos.get(a.name).y);
  const result = {
    list, pos, top,
    rootY: topYs.length ? (Math.min(...topYs) + Math.max(...topYs)) / 2 : 0,
    rows: Math.max(row, 1),
    cols: Math.max(1, ...[...pos.values()].map((p) => p.x)) + 1,
  };
  layouts.set(tab, result);
  return result;
}

function picker(o, id) {
  const advs = data.advancements;
  const byName = new Map(advs.map((a) => [a.name, a]));
  const removed = new Set(val(o.key));
  let active = data.tabs[0].id;
  let query = "";

  const commit = () => setValue(o.key, advs.filter((a) => removed.has(a.name)).map((a) => a.name));
  const flip = (list, out) => {
    list.forEach((a) => (out ? removed.add(a.name) : removed.delete(a.name)));
    commit();
  };

  const search = el("input", { type: "search", id, placeholder: t("picker_filter") });
  search.setAttribute("aria-labelledby", `${id}-label`);
  const count = el("span", { className: "count", role: "status" });
  const challengeBtn = el("button", { type: "button" });
  const clearBtn = el("button", { type: "button", textContent: t("picker_clear") });
  const tabs = el("div", { className: "tabs", role: "tablist" });
  const notice = el("p", { className: "notice" });
  const tabBtn = el("button", { type: "button", className: "tabaction" });
  const stage = el("div", { className: "stage" });
  const legend = el("div", { className: "legend" },
    ...["task", "goal", "challenge"].map((f) => el("span", {}, el("i", { className: `swatch frame-${f}` }), t(`legend_${f}`))),
    el("span", {}, el("i", { className: "swatch removed" }), t("legend_removed")),
    el("span", {}, el("i", { className: "warnbadge" , textContent: "!" }), t("legend_unreasonable")),
    el("span", { className: "helpline", textContent: t("picker_help") }));

  const inTab = (tab) => advs.filter((a) => a.tab === tab);
  const challenges = advs.filter((a) => a.frame === "challenge");
  const allOut = (list) => list.every((a) => removed.has(a.name));

  function tile(a, place) {
    const off = offReason(a);
    const out = removed.has(a.name) || !!off;
    const b = el("button", { type: "button", className: `tile${out ? " out" : ""}${off ? " off" : ""}${place ? " placed" : ""}` });
    b.title = `${a.name}\n${a.desc}`;
    b.setAttribute("aria-pressed", String(out));
    b.setAttribute("aria-label", `${a.name}, ${t(out ? "tile_removed" : "tile_kept")}`);
    const ico = el("span", { className: `ico frame-${a.frame}` }, iconImg(a.icon));
    b.append(ico, el("span", { className: "cap", textContent: a.name }));
    // on the tile, not the icon: the challenge frame is clipped to a star
    if (isUnreasonable(a)) b.append(el("i", { className: "warnbadge corner", title: t("warn_badge"), textContent: "!" }));
    if (place) Object.assign(b.style, place);
    if (!off) b.addEventListener("click", () => flip([a], !removed.has(a.name)));
    else b.setAttribute("aria-disabled", "true");
    return b;
  }

  function tree(tab) {
    const L = layoutFor(tab.id);
    const w = L.cols * COLW + PAD * 2, h = L.rows * ROWH + PAD * 2;
    const cx = (x) => PAD + x * COLW + COLW / 2;
    const cy = (y) => PAD + y * ROWH + ICON / 2;
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("width", w); svg.setAttribute("height", h); svg.setAttribute("aria-hidden", "true");
    const link = (from, to) => {
      const x1 = cx(from.x) + ICON / 2, y1 = cy(from.y), x2 = cx(to.x) - ICON / 2, y2 = cy(to.y), xm = (x1 + x2) / 2;
      const p = document.createElementNS(SVG, "path");
      p.setAttribute("d", `M${x1} ${y1}H${xm}V${y2}H${x2}`);
      svg.append(p);
    };
    const rootPos = { x: 0, y: L.rootY };
    L.top.forEach((a) => link(rootPos, L.pos.get(a.name)));
    L.list.forEach((a) => { if (a.parent && L.pos.has(a.parent)) link(L.pos.get(a.parent), L.pos.get(a.name)); });
    const at = (p) => ({ left: `${cx(p.x) - COLW / 2}px`, top: `${PAD + p.y * ROWH}px`, width: `${COLW}px` });
    const root = el("div", { className: "tile placed rootnode", title: t("tab_root") },
      el("span", { className: "ico frame-task" }, iconImg(tab.icon)),
      el("span", { className: "cap", textContent: tab.title }));
    Object.assign(root.style, at(rootPos));
    const canvas = el("div", { className: "canvas" }, svg, root, ...L.list.map((a) => tile(a, at(L.pos.get(a.name)))));
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    return el("div", { className: "treewrap" }, canvas);
  }

  function warningCard(tab) {
    const show = el("button", { type: "button", className: "primary", textContent: t("warn_show") });
    show.addEventListener("click", () => { state.acknowledged = true; draw(); });
    return el("div", { className: "warncard", role: "alert" },
      el("h3", {}, el("i", { className: "warnbadge", textContent: "!" }), t("warn_title")),
      el("p", { textContent: t("warn_body", { n: inTab(tab).length }) }), show);
  }

  function draw() {
    const q = query.trim().toLowerCase();
    tabs.replaceChildren(...data.tabs.map((tab) => {
      const list = inTab(tab.id);
      const n = list.filter((a) => removed.has(a.name)).length;
      const b = el("button", { type: "button", className: "tab", role: "tab" },
        iconImg(tab.icon, "tabico"), el("span", { textContent: tab.id === "bacap" ? "BACAP" : tab.title }));
      if (tab.id === "challenges") b.append(el("i", { className: "warnbadge", textContent: "!" }));
      if (n) b.append(el("span", { className: "badge", textContent: n }));
      b.setAttribute("aria-selected", String(!q && tab.id === active));
      b.addEventListener("click", () => { active = tab.id; search.value = query = ""; draw(); });
      return b;
    }));

    const tab = data.tabs.find((x) => x.id === active);
    const tabList = inTab(active);
    const gated = !q && active === "challenges" && !state.acknowledged;
    const reason = !q && !gated && tabList.every((a) => offReason(a)) ? offReason(tabList[0]) : null;
    if (gated) stage.replaceChildren(warningCard(active));
    else if (q) {
      const shown = advs.filter((a) => a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)).slice(0, 300);
      stage.replaceChildren(el("div", { className: "grid" },
        ...(shown.length ? shown.map((a) => tile(a)) : [el("p", { className: "empty", textContent: t("no_results") })])));
    } else stage.replaceChildren(tree(tab));

    notice.hidden = !reason;
    notice.textContent = reason ? t(reason) : "";
    tabBtn.hidden = !!q || gated || !!reason;
    tabBtn.textContent = allOut(tabList) ? t("tab_restore") : t("tab_remove");
    count.textContent = t("picker_excluded", { n: removed.size });
    challengeBtn.textContent = allOut(challenges) ? t("picker_back_challenge") : t("picker_no_challenge");
    // narrow screens scroll the tab strip: keep the chosen tab in view
    const selected = tabs.querySelector('[aria-selected="true"]');
    if (selected) tabs.scrollLeft = selected.offsetLeft - (tabs.clientWidth - selected.offsetWidth) / 2;
  }

  search.addEventListener("input", () => { query = search.value; draw(); });
  clearBtn.addEventListener("click", () => { removed.clear(); commit(); });
  challengeBtn.addEventListener("click", () => flip(challenges, !allOut(challenges)));
  tabBtn.addEventListener("click", () => flip(inTab(active), !allOut(inTab(active))));
  refreshers.push(() => {
    // keep the scroll position of the tree while tiles change
    const wrap = stage.querySelector(".treewrap");
    const top = wrap?.scrollTop, left = wrap?.scrollLeft;
    draw();
    const next = stage.querySelector(".treewrap");
    if (next && wrap) { next.scrollTop = top; next.scrollLeft = left; }
  });

  draw();
  return el("div", { className: "picker" },
    el("div", { className: "toolbar" }, search, count, tabBtn, challengeBtn, clearBtn),
    tabs, notice, stage, legend);
}

/* ---------- sections ---------- */

function startSection() {
  const presets = el("div", { className: "presets" }, ...Object.keys(PRESETS).map((k) => {
    const b = el("button", { type: "button", textContent: t(k) });
    b.addEventListener("click", () => { state.values = { ...PRESETS[k] }; renderPanel(); flash(t(k)); });
    return b;
  }));
  const name = el("input", { type: "text", id: "name", maxLength: 16, value: state.name });
  name.addEventListener("input", () => { state.name = name.value; refresh(); });
  const desc = el("input", { type: "text", id: "description", value: state.description });
  desc.addEventListener("input", () => { state.description = desc.value; refresh(); });
  return [
    el("section", { className: "card" }, el("h2", { textContent: t("presets") }), el("p", { className: "hint", textContent: t("presets_hint") }), presets),
    el("section", { className: "card" }, el("h2", { textContent: t("player") }),
      el("div", { className: "field" }, el("label", { htmlFor: "name", textContent: t("name") }), name, el("p", { className: "hint", textContent: t("name_hint") })),
      el("div", { className: "field" }, el("label", { htmlFor: "description", textContent: t("description") }), desc, el("p", { className: "hint", textContent: t("description_hint") }))),
  ];
}

// Dims the BACAP fields (and keeps them out of the tab order) while BACAP is off.
function dimWhenBacapOff(card) {
  refreshers.push(() => {
    const on = val("include_bacap");
    card.querySelectorAll(".field").forEach((f) => {
      const dim = f.dataset.key !== "include_bacap" && !on;
      f.classList.toggle("dim", dim);
      f.inert = dim;
    });
    card.querySelector(".off-note").hidden = on;
  });
}

function groupSection(g) {
  const card = el("section", { className: "card" }, el("h2", { textContent: t(`nav_${g}`) }),
    el("div", { className: "optgrid" }, ...data.options.filter((o) => o.group === g && o.type !== "set").map(control)));
  if (g === "BACAP") {
    card.append(el("p", { className: "notice off-note", textContent: t("bacap_off") }));
    dimWhenBacapOff(card);
  }
  return [card];
}

// The picker gets the whole panel, like the advancement screen of the game.
function pickerSection() {
  const card = el("section", { className: "card wide fill" },
    el("h2", { className: "sr", textContent: t("nav_picker") }),
    el("p", { className: "notice off-note", textContent: t("bacap_off") }),
    control(opt("bacap_excluded")));
  dimWhenBacapOff(card);
  return [card];
}

function renderPanel() {
  refreshers.length = 0;
  const content = state.section === "start" ? startSection()
    : state.section === "picker" ? pickerSection() : groupSection(state.section);
  $("#panel").classList.toggle("picking", state.section === "picker");
  $("#panel").replaceChildren(...content);
  refresh();
}

function renderNav() {
  const nav = $("#nav");
  nav.setAttribute("aria-label", t("nav_label"));
  nav.replaceChildren(...SECTIONS.map((id) => {
    const b = el("button", { type: "button", className: "navbtn" }, iconImg(`minecraft:${NAV_ICON[id]}`, "navico"),
      el("span", { textContent: t(`nav_${id}`) }));
    if (id === state.section) b.setAttribute("aria-current", "page");
    b.addEventListener("click", () => {
      state.section = id;
      renderNav();
      renderPanel();
      $("#panel").scrollTop = 0;
    });
    return b;
  }));
}

function applyStatic() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((n) => (n.textContent = t(n.dataset.i18n)));
  $("#lang").replaceChildren(...Object.entries(LANGS).map(([code, name]) => {
    const b = el("button", { type: "button", textContent: name, lang: code });
    b.setAttribute("aria-pressed", String(code === state.lang));
    b.addEventListener("click", () => { state.lang = code; localStorage.setItem("lang", code); renderAll(); });
    return b;
  }));
}

function renderAll() {
  t = makeT(state.lang);
  applyStatic();
  renderNav();
  renderPanel();
}

function flash(msg, ms = 2500) {
  $("#status").textContent = msg;
  setTimeout(() => ($("#status").textContent = ""), ms);
}

function toggleDrawer(open) {
  $("#drawer").hidden = !open;
  $("#viewyaml").setAttribute("aria-expanded", String(open));
  if (open) $("#closeyaml").focus(); else $("#viewyaml").focus();
}

async function main() {
  state.lang = pickLang();
  t = makeT(state.lang);
  try {
    [data, icons] = await Promise.all(["options.json", "icons.json"].map((f) => fetch(f).then((r) => r.json())));
  } catch (e) {
    $("#output").textContent = t("load_error", { msg: e.message });
    return;
  }
  load();
  $("#loading").remove();
  renderAll();
  $("#viewyaml").addEventListener("click", () => toggleDrawer($("#drawer").hidden));
  $("#closeyaml").addEventListener("click", () => toggleDrawer(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) toggleDrawer(false); });
  $("#goalfix").addEventListener("click", () => { state.values.advancement_goal = counts().total; renderPanel(); });
  $("#reset").addEventListener("click", () => {
    if (Object.keys(state.values).length && !confirm(t("reset_confirm"))) return;
    state.values = {};
    renderPanel();
    flash(t("reset_done"));
  });
  $("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(yamlText()); flash(t("copied")); }
    catch { flash(t("copy_failed")); }
  });
  $("#download").addEventListener("click", () => {
    const file = ((state.name.trim() || "Player").replace(/[^\w.-]+/g, "_")) + ".yaml";
    const a = el("a", { href: URL.createObjectURL(new Blob([yamlText()], { type: "text/yaml" })), download: file });
    a.click();
    URL.revokeObjectURL(a.href);
    flash(t("downloaded"), 7000);
  });
}

main();
