// Builds the player YAML. Kept free of DOM code so it can be tested with Node.

const q = (s) => JSON.stringify(String(s)); // double-quoted JSON is valid YAML

function value(option, v) {
  switch (option.type) {
    case "toggle": return v ? "true" : "false";
    case "range": return String(v);
    case "choice": return v;
    case "set": return v.length ? "\n" + v.map((x) => `    - ${q(x)}`).join("\n") : " []";
    default: throw new Error(`unknown option type ${option.type}`);
  }
}

export function buildYaml({ game, name, description, options, values }) {
  const lines = [
    `name: ${q(name || "Player")}`,
    `description: ${q(description || `${game} player options`)}`,
    `game: ${game}`,
    `${game}:`,
  ];
  for (const o of options) {
    const v = o.key in values ? values[o.key] : o.default;
    const rendered = value(o, v);
    lines.push(rendered.startsWith("\n") || rendered.startsWith(" ")
      ? `  ${o.key}:${rendered}` : `  ${o.key}: ${rendered}`);
  }
  return lines.join("\n") + "\n";
}
