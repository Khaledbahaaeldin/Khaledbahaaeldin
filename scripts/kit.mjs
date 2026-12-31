// Shared drawing helpers. Fonts can't load inside an <img> SVG, so text is drawn
// as outlines (Geist, SIL Open Font License). No dependencies.
import fs from "node:fs";

const here = new URL(".", import.meta.url);
const glyphs = JSON.parse(fs.readFileSync(new URL("glyphs.json", here), "utf8"));

export const themes = {
  light: { bg: "#f4f2ed", fg: "#111111", muted: "#63625c", panel: "#e9e6df", line: "#11111122", budzy: "#006972" },
  dark: { bg: "#191917", fg: "#e8e6e0", muted: "#96948d", panel: "#292926", line: "#e8e6e026", budzy: "#519599" },
};

export const width = (str, size, { w = "m", track = -0.035 } = {}) => {
  let x = 0;
  [...str].forEach((c, i) => (x += glyphs[w].g[c][0] + track * 1000 + (glyphs[w].kern[c + str[i + 1]] ?? 0)));
  return ((x - track * 1000) * size) / 1000;
};

/** One line of text as a path. `x` is the left edge, or the right edge with end: true. */
export function text(str, x, y, size, { w = "m", track = -0.035, fill = "currentColor", end = false, cls = "" } = {}) {
  let pen = end ? x - width(str, size, { w, track }) : x;
  const k = size / 1000;
  let d = "";
  [...str].forEach((c, i) => {
    const [adv, path] = glyphs[w].g[c];
    const nums = { M: "xy", L: "xy", Q: "xyxy", C: "xyxyxy" };
    d += path.replace(/([MLQC])([^MLQCZ]*)/g, (_, op, args) => {
      const v = args.trim().match(/-?\d*\.?\d+/g).map(Number);
      return op + v.map((n, j) => +(n * k + (nums[op][j] === "x" ? pen : y)).toFixed(1)).join(" ");
    });
    pen += (adv + track * 1000 + (glyphs[w].kern[c + str[i + 1]] ?? 0)) * k;
  });
  return `<path${cls ? ` class="${cls}"` : ""} fill="${fill}" d="${d}"/>`;
}

export const lines = (list, x, y, size, leading, opts) => list.map((s, i) => text(s, x, y + i * leading, size, opts)).join("");

export const shot = (name) =>
  "data:image/webp;base64," + fs.readFileSync(new URL(`shots/${name}.webp`, here)).toString("base64");

/** Round dots as one stroked path: animating stroke-width resizes them all at once. */
export const dots = (points) => points.map(([x, y]) => `M${+x.toFixed(1)} ${+y.toFixed(1)}h0`).join("");

export function save(name, w, h, bg, css, body, defs = "") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><style>${css.replace(/\s*\n\s*/g, "")}</style><defs><clipPath id="card"><rect width="${w}" height="${h}" rx="28"/></clipPath>${defs}</defs><g clip-path="url(#card)"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</g></svg>\n`;
  fs.writeFileSync(new URL(`../art/${name}.svg`, here), svg);
  return svg.length;
}
