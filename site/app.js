import { buildYaml } from "./yaml.js";

const ORDER = ["Goal", "BACAP", "World", "Advancements", "Other"];
const state = { values: {} };
let data;

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

function hint(text) {
  return el("p", { className: "hint", textContent: text });
}

function control(o) {
  const id = `opt-${o.key}`;
  const set = (v) => { state.values[o.key] = v; render(); };
  const wrap = el("div", { className: "field" });

  if (o.type === "toggle") {
    const box = el("input", { type: "checkbox", id, checked: o.default });
    box.addEventListener("change", () => set(box.checked));
    wrap.append(el("label", { className: "check", htmlFor: id }, box, o.label));
  } else if (o.type === "range") {
    const num = el("input", { type: "number", id, min: o.min, max: o.max, value: o.default });
    num.addEventListener("input", () => {
      const n = Math.min(o.max, Math.max(o.min, Math.round(Number(num.value))));
      if (Number.isFinite(n) && num.value !== "") set(n);
    });
    wrap.append(el("label", { htmlFor: id, textContent: `${o.label} (${o.min} to ${o.max})` }), num);
  } else if (o.type === "choice") {
    const sel = el("select", { id }, ...o.choices.map((c) => el("option", { value: c, textContent: c.replace(/_/g, " ") })));
    sel.value = o.default;
    sel.addEventListener("change", () => set(sel.value));
    wrap.append(el("label", { htmlFor: id, textContent: o.label }), sel);
  } else if (o.type === "set") {
    wrap.append(setControl(o, id, set));
  }
  if (o.doc) wrap.append(hint(o.doc));
  return wrap;
}

function setControl(o, id, set) {
  const chosen = new Set();
  const count = el("span", { className: "count" });
  const filter = el("input", { type: "search", id, placeholder: "Filter advancements" });
  const clear = el("button", { type: "button", textContent: "Clear" });
  const list = el("div", { className: "picklist", role: "group" });
  list.setAttribute("aria-label", o.label);
  const rows = o.values.map((name) => {
    const box = el("input", { type: "checkbox" });
    box.addEventListener("change", () => {
      box.checked ? chosen.add(name) : chosen.delete(name);
      sync();
    });
    const row = el("label", { className: "row" }, box, el("span", { textContent: name }),
      el("small", { textContent: data.categories[name] || "" }));
    list.append(row);
    return { name, box, row };
  });
  const sync = () => {
    count.textContent = `${chosen.size} excluded`;
    set(o.values.filter((n) => chosen.has(n)));
  };
  filter.addEventListener("input", () => {
    const f = filter.value.trim().toLowerCase();
    rows.forEach((r) => { r.row.hidden = f !== "" && !r.name.toLowerCase().includes(f); });
  });
  clear.addEventListener("click", () => { chosen.clear(); rows.forEach((r) => (r.box.checked = false)); sync(); });
  count.textContent = "0 excluded";
  return el("div", { className: "setbox" },
    el("label", { htmlFor: id, textContent: o.label }),
    el("div", { className: "setbar" }, filter, count, clear), list);
}

function render() {
  const yaml = buildYaml({
    game: data.game,
    name: $("#name").value.trim(),
    description: $("#description").value.trim(),
    options: data.options,
    values: state.values,
  });
  $("#output").textContent = yaml;
  return yaml;
}

function build() {
  const root = $("#groups");
  root.replaceChildren();
  for (const g of ORDER) {
    const opts = data.options.filter((o) => o.group === g);
    if (!opts.length) continue;
    const fs = el("fieldset", { className: "card" }, el("legend", { textContent: g }));
    opts.forEach((o) => fs.append(control(o)));
    root.append(fs);
  }
}

function flash(msg) {
  $("#status").textContent = msg;
  setTimeout(() => ($("#status").textContent = ""), 2500);
}

async function main() {
  data = await (await fetch("options.json")).json();
  build();
  render();
  $("#name").addEventListener("input", render);
  $("#description").addEventListener("input", render);
  $("#reset").addEventListener("click", () => { state.values = {}; build(); render(); flash("Reset to defaults"); });
  $("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(render()); flash("Copied"); }
    catch { flash("Copy failed, select the text instead"); }
  });
  $("#download").addEventListener("click", () => {
    const file = (($("#name").value.trim() || "Player").replace(/[^\w.-]+/g, "_")) + ".yaml";
    const a = el("a", { href: URL.createObjectURL(new Blob([render()], { type: "text/yaml" })), download: file });
    a.click();
    URL.revokeObjectURL(a.href);
  });
}

main().catch((e) => { $("#output").textContent = `Could not load the options: ${e.message}`; });
