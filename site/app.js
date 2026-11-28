import { buildYaml } from "./yaml.js";
import { LANGS, makeT, optionText, choiceLabel } from "./i18n.js";

// Item icons come from the PrismarineJS minecraft-assets repository (Mojang textures, hotlinked, not stored here).
const ICON_BASE = "https://raw.githubusercontent.com/PrismarineJS/minecraft-assets/master/data/26.1";
const ORDER = ["BACAP", "Goal", "World", "Advancements", "Other"];
const COLLAPSED = new Set(["World", "Advancements", "Other"]); // rarely changed, closed by default
const PRESETS = {
  preset_vanilla: { include_bacap: false },
  preset_bacap: { include_bacap: true },
  preset_all: { include_bacap: true, bacap_super_challenges: true },
  preset_test: { include_bacap: true, advancement_goal: 5, required_bosses: "none" },
};

const state = { values: {}, lang: "en" };
let data;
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

function setValue(key, v) {
  state.values[key] = v;
  refresh();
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
  $("#sumtext").textContent = [
    t("sum_vanilla", { n: vanilla }),
    val("include_bacap") ? t("sum_bacap", { n: bacap }) : null,
    t("sum_total", { n: total }),
    t("sum_goal", { n: goal }),
  ].filter(Boolean).join(" · ");
  // a goal above the location count makes generation fail ("Game appears as unbeatable")
  $("#goalwarn").hidden = goal <= total;
  $("#goalmsg").textContent = t("goal_warn", { goal, total });
  $("#goalfix").textContent = t("goal_fix", { total });
}

function save() {
  try {
    localStorage.setItem("opts", JSON.stringify({
      values: state.values, name: $("#name").value, description: $("#description").value,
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
  if (typeof saved.name === "string") $("#name").value = saved.name.slice(0, 16);
  if (typeof saved.description === "string") $("#description").value = saved.description;
}

function yamlText() {
  return buildYaml({
    game: data.game,
    name: $("#name").value.trim(),
    description: $("#description").value.trim(),
    options: data.options,
    values: state.values,
  });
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

/* ---------- advancement picker ---------- */

function iconImg(id, cls = "") {
  const name = id.split(":")[1];
  const img = el("img", { className: cls, alt: "", loading: "lazy", decoding: "async", width: 32, height: 32 });
  const sources = [`${ICON_BASE}/items/${name}.png`, `${ICON_BASE}/blocks/${name}.png`];
  let i = 0;
  img.src = sources[i];
  img.addEventListener("error", () => {
    if (++i < sources.length) img.src = sources[i];
    else img.replaceWith(el("span", { className: `fb ${cls}`, textContent: name[0].toUpperCase() }));
  });
  return img;
}

// shortcut: same rules as create_bacap_locations in apworld/minecraft/__init__.py, keep them in sync
function offReason(a) {
  if (a.tab === "statistics" && !val("bacap_statistics")) return "tab_off_stats";
  if ((a.tab === "challenges" || a.name === "Super Challenges Milestone") && !val("bacap_super_challenges"))
    return "tab_off_super";
  return null;
}

function picker(o, id) {
  const advs = data.advancements;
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
  const grid = el("div", { className: "grid" });
  const legend = el("div", { className: "legend" },
    ...["task", "goal", "challenge"].map((f) => el("span", {}, el("i", { className: `swatch frame-${f}` }), t(`legend_${f}`))),
    el("span", {}, el("i", { className: "swatch removed" }), t("legend_removed")));

  const inTab = (tab) => advs.filter((a) => a.tab === tab);
  const challenges = advs.filter((a) => a.frame === "challenge");
  const allOut = (list) => list.every((a) => removed.has(a.name));

  function tile(a) {
    const off = offReason(a);
    const out = removed.has(a.name) || !!off;
    const b = el("button", { type: "button", className: `tile${out ? " out" : ""}${off ? " off" : ""}` });
    b.title = `${a.name}\n${a.desc}`;
    b.setAttribute("aria-pressed", String(out));
    b.setAttribute("aria-label", `${a.name}, ${t(out ? "tile_removed" : "tile_kept")}`);
    b.append(el("span", { className: `ico frame-${a.frame}` }, iconImg(a.icon)), el("span", { className: "cap", textContent: a.name }));
    if (!off) b.addEventListener("click", () => flip([a], !removed.has(a.name)));
    else b.setAttribute("aria-disabled", "true");
    return b;
  }

  function draw() {
    const q = query.trim().toLowerCase();
    // tabs
    tabs.replaceChildren(...data.tabs.map((tab) => {
      const list = inTab(tab.id);
      const n = list.filter((a) => removed.has(a.name)).length;
      const b = el("button", { type: "button", className: "tab", role: "tab" },
        iconImg(tab.icon, "tabico"), el("span", { textContent: tab.id === "bacap" ? "BACAP" : tab.title }));
      if (n) b.append(el("span", { className: "badge", textContent: n }));
      b.setAttribute("aria-selected", String(!q && tab.id === active));
      b.addEventListener("click", () => { active = tab.id; search.value = query = ""; draw(); });
      return b;
    }));
    // grid
    const shown = q
      ? advs.filter((a) => a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)).slice(0, 300)
      : inTab(active);
    grid.replaceChildren(...(shown.length ? shown.map(tile) : [el("p", { className: "empty", textContent: t("no_results") })]));
    // tab notice and action
    const tabList = inTab(active);
    const reason = !q && tabList.every((a) => offReason(a)) ? offReason(tabList[0]) : null;
    notice.hidden = !reason;
    notice.textContent = reason ? t(reason) : "";
    tabBtn.hidden = !!q || !!reason;
    tabBtn.textContent = allOut(inTab(active)) ? t("tab_restore") : t("tab_remove");
    // toolbar
    count.textContent = t("picker_excluded", { n: removed.size });
    challengeBtn.textContent = allOut(challenges) ? t("picker_back_challenge") : t("picker_no_challenge");
  }

  search.addEventListener("input", () => { query = search.value; draw(); });
  clearBtn.addEventListener("click", () => { removed.clear(); commit(); });
  challengeBtn.addEventListener("click", () => flip(challenges, !allOut(challenges)));
  tabBtn.addEventListener("click", () => flip(inTab(active), !allOut(inTab(active))));
  refreshers.push(draw);

  draw();
  return el("div", { className: "picker" },
    el("p", { className: "hint", textContent: t("picker_help") }),
    el("div", { className: "toolbar" }, search, count, challengeBtn, clearBtn),
    tabs, el("div", { className: "tabbar" }, notice, tabBtn), grid, legend);
}

/* ---------- page ---------- */

function applyStatic() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((n) => (n.textContent = t(n.dataset.i18n)));
  $("#lang").replaceChildren(...Object.entries(LANGS).map(([code, name]) => {
    const b = el("button", { type: "button", textContent: name, lang: code });
    b.setAttribute("aria-pressed", String(code === state.lang));
    b.addEventListener("click", () => { state.lang = code; localStorage.setItem("lang", code); renderAll(); });
    return b;
  }));
  $("#presets").replaceChildren(...Object.keys(PRESETS).map((k) => {
    const b = el("button", { type: "button", textContent: t(k) });
    b.addEventListener("click", () => { state.values = { ...PRESETS[k] }; renderAll(); });
    return b;
  }));
}

function renderAll() {
  t = makeT(state.lang);
  refreshers.length = 0;
  applyStatic();
  const root = $("#groups");
  root.replaceChildren();
  for (const g of ORDER) {
    const opts = data.options.filter((o) => o.group === g);
    if (!opts.length) continue;
    const fs = COLLAPSED.has(g)
      ? el("details", { className: "card", id: `group-${g}` }, el("summary", { textContent: t(`group_${g}`) }))
      : el("fieldset", { className: "card", id: `group-${g}` }, el("legend", { textContent: t(`group_${g}`) }));
    opts.forEach((o) => fs.append(control(o)));
    if (g === "BACAP") fs.append(el("p", { className: "notice off-note", textContent: t("bacap_off") }));
    root.append(fs);
  }
  refreshers.push(() => {
    const on = val("include_bacap");
    document.querySelectorAll("#group-BACAP .field").forEach((f) => {
      const dim = f.dataset.key !== "include_bacap" && !on;
      f.classList.toggle("dim", dim);
      f.inert = dim;
    });
    $("#group-BACAP .off-note").hidden = on;
  });
  refresh();
}

function flash(msg, ms = 2500) {
  $("#status").textContent = msg;
  setTimeout(() => ($("#status").textContent = ""), ms);
}

async function main() {
  state.lang = pickLang();
  t = makeT(state.lang);
  try {
    data = await (await fetch("options.json")).json();
  } catch (e) {
    $("#output").textContent = t("load_error", { msg: e.message });
    return;
  }
  load();
  renderAll();
  $("#loading").remove();
  $("#name").addEventListener("input", refresh);
  $("#description").addEventListener("input", refresh);
  $("#goalfix").addEventListener("click", () => { state.values.advancement_goal = counts().total; renderAll(); });
  $("#reset").addEventListener("click", () => {
    if (Object.keys(state.values).length && !confirm(t("reset_confirm"))) return;
    state.values = {};
    renderAll();
    flash(t("reset_done"));
  });
  $("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(yamlText()); flash(t("copied")); }
    catch { flash(t("copy_failed")); }
  });
  $("#download").addEventListener("click", () => {
    const file = (($("#name").value.trim() || "Player").replace(/[^\w.-]+/g, "_")) + ".yaml";
    const a = el("a", { href: URL.createObjectURL(new Blob([yamlText()], { type: "text/yaml" })), download: file });
    a.click();
    URL.revokeObjectURL(a.href);
    flash(t("downloaded"), 7000);
  });
}

main();
