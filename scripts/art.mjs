// Draws the README artwork: node scripts/art.mjs
// Every scene comes in light and dark, wide and phone. Reduced motion gets a still.
import { themes, text, lines, width, shot, dots, save } from "./kit.mjs";

const EMBER = "#ff7a3d", BUDZY = "#006972", MINDEX = "#7c8cf8", BOOK = "#c98a5b";
const still = (css) => `@media (prefers-reduced-motion:reduce){${css}}`;

// ---------- marks: point-in-shape tests on a 200 x 200 board, as on the website ----------
const marks = {
  emberbyte: {
    fill: ["M116 4C108 48 38 72 38 134A62 62 0 0 0 162 134C162 106 148 90 143 64C138 76 130 83 119 87C129 60 128 30 116 4Z"],
    cut: ["M102 108C98 128 76 136 76 156A25 25 0 0 0 126 156C126 140 108 130 102 108Z"],
  },
  budzy: {
    fill: ["M16 62A36 36 0 1 1 88 62A36 36 0 0 1 80 85V166A14 14 0 0 1 52 166V98A36 36 0 0 1 16 62Z", "M184 62A36 36 0 1 0 112 62A36 36 0 0 0 120 85V166A14 14 0 0 0 148 166V98A36 36 0 0 0 184 62Z"],
    cut: ["M34 62A9 9 0 1 0 52 62A9 9 0 1 0 34 62Z", "M148 62A9 9 0 1 0 166 62A9 9 0 1 0 148 62Z"],
  },
  mindex: { fill: ["M34 14H124L166 56V156H92L58 190V156H34Z"], cut: ["M58 72H142V84H58Z", "M58 98H142V110H58Z", "M58 124H110V136H58Z"] },
  literaryhub: { fill: ["M8 48C40 34 72 38 94 56V168C72 150 40 146 8 160Z", "M192 48C160 34 128 38 106 56V168C128 150 160 146 192 160Z"], cut: [] },
};
function polygon(d) {
  const t = d.match(/[A-Z]|-?\d+(?:\.\d+)?/g);
  const pts = [];
  let i = 0, x = 0, y = 0, op = "";
  const n = () => Number(t[i++]);
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) op = t[i++];
    if (op === "Z") break;
    if (op === "M" || op === "L") pts.push([(x = n()), (y = n())]);
    else if (op === "H") pts.push([(x = n()), y]);
    else if (op === "V") pts.push([x, (y = n())]);
    else if (op === "C") {
      const [a, b, c, e, f, g] = [n(), n(), n(), n(), n(), n()];
      for (let s = 1; s <= 16; s++) {
        const u = s / 16, v = 1 - u;
        pts.push([v ** 3 * x + 3 * v * v * u * a + 3 * v * u * u * c + u ** 3 * f, v ** 3 * y + 3 * v * v * u * b + 3 * v * u * u * e + u ** 3 * g]);
      }
      [x, y] = [f, g];
    } else if (op === "A") {
      const r0 = n(); n(); n();
      const large = n(), sweep = n(), ex = n(), ey = n();
      const dx = (x - ex) / 2, dy = (y - ey) / 2, half = Math.hypot(dx, dy), r = Math.max(r0, half);
      const m = ((large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, r * r - half * half))) / (half || 1);
      const cx = m * dy + (x + ex) / 2, cy = -m * dx + (y + ey) / 2;
      const a0 = Math.atan2(y - cy, x - cx);
      let da = Math.atan2(ey - cy, ex - cx) - a0;
      if (sweep && da < 0) da += 2 * Math.PI;
      if (!sweep && da > 0) da -= 2 * Math.PI;
      for (let s = 1; s <= 24; s++) pts.push([cx + r * Math.cos(a0 + (da * s) / 24), cy + r * Math.sin(a0 + (da * s) / 24)]);
      [x, y] = [ex, ey];
    }
  }
  return pts;
}
const inside = (p, x, y) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
};

// ---------- hero ----------
function hero(theme, phone) {
  const c = themes[theme];
  const [W, H] = phone ? [640, 960] : [1200, 600];
  const [cx, cy, size, gap] = phone ? [320, 262, 400, 14] : [945, 262, 410, 14];
  const names = ["Emberbyte", "Budzy", "Mindex IO", "LiteraryHub"];
  const tint = [EMBER, c.budzy, MINDEX, BOOK];
  const RINGS = 9, STEP = 4, LOOP = 16;
  let body = "";

  // The quiet field, in three groups that breathe out of step.
  const field = [[], [], []];
  for (let y = gap / 2; y < (phone ? 510 : H); y += gap)
    for (let x = gap / 2 + (phone ? 5 : 0); x < W; x += gap) if (phone || x > 660) field[Math.floor(x / 90 + y / 70) % 3].push([x, y]);
  field.forEach((p, i) => (body += `<path class="f" style="animation-delay:${-i * 2.4}s" stroke="${c.fg}" stroke-width="2" d="${dots(p)}"/>`));

  Object.values(marks).forEach((m, k) => {
    const fill = m.fill.map(polygon), cut = m.cut.map(polygon);
    const rings = Array.from({ length: RINGS }, () => []);
    const cols = Math.floor(size / gap / 2);
    for (let j = -cols; j <= cols; j++)
      for (let i = -cols; i <= cols; i++) {
        const x = i * gap, y = j * gap;
        const u = (x / size + 0.5) * 200, v = (y / size + 0.5) * 200;
        const on = (a) => fill.some((p) => inside(p, a, v)) && !cut.some((p) => inside(p, a, v));
        const next = (gap / size) * 200;
        if (on(u) && (on(u - next) || on(u + next)))
          rings[Math.min(RINGS - 1, Math.floor((Math.hypot(x, y) / size) * 1.5 * RINGS))].push([cx + x, cy + y]);
      }
    rings.forEach((p, r) => p.length && (body += `<path class="m m${k}" style="animation-delay:${(k * STEP - 1 + r * 0.06).toFixed(2)}s" stroke="${tint[k]}" d="${dots(p)}"/>`));
  });

  const X = phone ? 40 : 56, s = phone ? 60 : 62, lead = s * 1.05;
  const copy = phone ? ["I build AI systems", "that stay up, and", "open source you", "can trust."] : ["I build AI systems", "that stay up, and open", "source you can trust."];
  const y0 = phone ? 588 : 250;
  body += text("Khaled Bahaaeldin", X, y0, s, { fill: c.fg, track: -0.045 });
  body += lines(copy, X, y0 + lead, s, lead, { fill: c.muted, track: -0.045 });

  let x = X;
  const ns = phone ? 27 : 24, ny = H - (phone ? 50 : 48);
  names.forEach((n, k) => {
    body += text(n, x, ny, ns, { fill: c.muted, track: -0.02 }) + text(n, x, ny, ns, { fill: c.fg, track: -0.02, cls: `n n${k}` }).replace("<path ", `<path style="animation-delay:${k * STEP - 1}s" `);
    x += width(n, ns, { track: -0.02 }) + (phone ? 25 : 30);
  });

  save(`hero-${phone ? "phone" : "wide"}-${theme}`, W, H, c.bg, `
    path{stroke-linecap:round}
    .f{opacity:.16;animation:f 7s cubic-bezier(.45,0,.55,1) infinite alternate}
    .m{stroke-width:0;animation:m ${LOOP}s cubic-bezier(.77,0,.175,1) infinite}
    .n{opacity:0;animation:n ${LOOP}s ease infinite}
    @keyframes f{from{opacity:.1}to{opacity:.26}}
    @keyframes m{0%{stroke-width:0}4%,24%{stroke-width:10.4}28%,100%{stroke-width:0}}
    @keyframes n{0%{opacity:0}3%,25%{opacity:1}28%,100%{opacity:0}}
    ${still(".f,.m,.n{animation:none}.m0{stroke-width:10.4}.n0{opacity:1}")}`, body);
}

// ---------- Bahaa Labs ----------
function labs(theme, phone) {
  const c = themes[theme];
  const [W, H] = phone ? [640, 980] : [1200, 680];
  const X = phone ? 40 : 48;
  const word = (W - 2 * X) / width("Bahaa Labs", 1, { track: -0.055 });
  const wy = phone ? 136 : 46 + word * 0.72;
  const name = (fill) => text("Bahaa Labs", X - word * 0.045, wy, word, { fill, track: -0.055 });
  const pw = phone ? 214 : 218, ph = pw * 2.17, r = pw * 0.13, bez = pw * 0.026;
  const at = phone ? [[98, 190], [328, 232]] : [[388, 228], [626, 284]];
  const T = 13;

  const rise = [15, 50].flatMap((k) => [0, 1].map((i) => `.p${k}${i}{animation:p${k}${i} ${T}s infinite}@keyframes p${k}${i}{0%,${k}%{transform:translateY(${130 + i * 60}px);animation-timing-function:cubic-bezier(.23,1,.32,1)}${k + 13}%,100%{transform:none}}`)).join("");
  const phoneArt = (img, [x, y], i, from) =>
    `<g class="p${from * 100}${i}"><rect x="${x - bez}" y="${y - bez}" width="${pw + 2 * bez}" height="${ph + 2 * bez}" rx="${r + bez}" fill="#0b0b0b"/><clipPath id="${img}"><rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="${r}"/></clipPath><image href="${shot(img)}" x="${x}" y="${y}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${img})"/></g>`;

  const product = ({ bg, ink, title, about, facts, imgs, from }) => {
    const crop = phone ? 706 : H;
    const ty = phone ? 772 : H - 158;
    return `<rect width="${W}" height="${H}" fill="${bg}"/>${name(ink)}<svg width="${W}" height="${crop}" viewBox="0 0 ${W} ${crop}">${imgs.map((im, i) => phoneArt(im, at[i], i, from)).join("")}</svg>` +
      text(title, X - 2, ty, phone ? 62 : 58, { fill: ink, track: -0.045 }) +
      lines(about, X, ty + (phone ? 58 : 46), phone ? 29 : 23, phone ? 41 : 32, { fill: ink, w: "r", track: -0.015 }) +
      (phone ? "" : facts.map((f, i) => text(f, W - X, H - 118 + i * 35, 22, { fill: ink, w: "r", track: -0.015, end: true })).join(""));
  };
  const intro = () =>
    `<rect width="${W}" height="${H}" fill="${c.panel}"/>${name(c.fg)}` +
    lines(["The name I build", "my own products under."], X, phone ? 720 : H - 104, phone ? 52 : 52, phone ? 58 : 57, { fill: c.fg, track: -0.04 }) +
    (phone ? lines(["Free and open source, with no", "accounts and no tracking."], X, 850, 30, 42, { fill: c.muted, w: "r", track: -0.015 }) : ["Free and open source,", "no accounts, no tracking"].map((f, i) => text(f, W - X, H - 80 + i * 33, 23, { fill: c.muted, w: "r", track: -0.015, end: true })).join(""));

  // Three wipes, always rising: intro > Emberbyte > Budzy > intro.
  const wipe = (id, from) =>
    `<clipPath id="${id}"><rect x="0" y="${H}" width="${W}" height="${H}"><animate attributeName="y" dur="${T}s" repeatCount="indefinite" values="${H};${H};0;0" keyTimes="0;${from};${from + 0.085};1" calcMode="spline" keySplines="0 0 1 1;.77 0 .175 1;0 0 1 1"/></rect></clipPath>`;
  const defs = wipe("w1", 0.15) + wipe("w2", 0.5) + wipe("w3", 0.915) + `<clipPath id="all"><rect width="${W}" height="${H}"/></clipPath>`;

  save(`labs-${phone ? "phone" : "wide"}-${theme}`, W, H, c.panel, rise + still("[class^=p]{animation:none}.a{clip-path:url(#all)}.b,.c{display:none}"),
    intro() +
    `<g class="a" clip-path="url(#w1)">${product({ bg: EMBER, ink: "#1c0d05", title: "Emberbyte", about: ["A free Android data-usage", "monitor. Runs on-device, with", "no internet permission."], facts: ["v1.0 in 3 weeks", "140+ downloads in 2 weeks", "1,000+ automated tests"], imgs: ["ember-home", "ember-themes"], from: 0.15 })}</g>` +
    `<g class="b" clip-path="url(#w2)">${product({ bg: BUDZY, ink: "#f3f8f7", title: "Budzy", about: ["A free Android app for Galaxy", "Buds and Soundcore earbuds.", "Redesigned from BudBuddy."], facts: ["18 earbud models", "350+ automated tests", "No account or ads"], imgs: ["budzy-home", "budzy-rules"], from: 0.5 })}</g>` +
    `<g class="c" clip-path="url(#w3)">${intro()}</g>`, defs);
}

// ---------- project strips: words on one side, the product working on the other ----------
function strip(name, theme, phone, { title, role, about, accent, scene, css }) {
  const c = themes[theme];
  const [W, H] = phone ? [640, 730] : [1200, 410];
  const X = phone ? 40 : 48;
  const words = phone
    ? text(title, X - 2, 470, 60, { fill: c.fg, track: -0.045 }) + text(role, X, 520, 28, { fill: c.muted, w: "r", track: -0.015 }) + lines(about, X, 590, 30, 42, { fill: c.fg, w: "r", track: -0.015 })
    : text(title, X - 2, 108, 62, { fill: c.fg, track: -0.045 }) + text(role, X, 152, 23, { fill: c.muted, w: "r", track: -0.015 }) + lines(about, X, 282, 25, 35, { fill: c.fg, w: "r", track: -0.015 });
  save(`${name}-${phone ? "phone" : "wide"}-${theme}`, W, H, c.bg, css, words + `<g transform="translate(${phone ? 40 : 592} ${phone ? 40 : 35})">${scene(c, accent)}</g>`);
}

// Mindex: a question is asked, an answer arrives, and it points at the page it came from.
const mindexScene = (c, accent) => {
  const bar = (x, y, w, i, fill = c.muted, h = 12) => `<rect class="bar" style="animation-delay:${i * 0.16}s" x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>`;
  return `<rect width="350" height="340" rx="22" fill="${c.panel}"/>` +
    `<g class="ask"><rect x="74" y="24" width="252" height="58" rx="20" fill="${accent}"/>${text("What changed?", 98, 61, 26, { fill: "#10132e", track: -0.025 })}</g>` +
    `<g opacity=".55">${bar(28, 120, 270, 0)}${bar(28, 148, 290, 1)}${bar(28, 176, 214, 2)}</g>` +
    `<g class="cite"><rect x="28" y="212" width="126" height="46" rx="23" fill="${accent}"/>${text("Page 12", 47, 243, 24, { fill: "#10132e", track: -0.02 })}</g>` +
    `<path class="link" d="M154 235C372 235 300 136 398 136" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>` +
    `<g><rect x="390" y="24" width="170" height="236" rx="14" fill="${c.panel}"/>` +
    [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="410" y="${52 + i * 28}" width="${[130, 118, 130, 130, 96, 130, 84][i]}" height="8" rx="4" fill="${c.fg}" opacity=".28"/>`).join("") +
    `<rect class="hit" x="402" y="98" width="146" height="50" rx="8" fill="${accent}" opacity=".5"/></g>` +
    text("12", 560, 292, 22, { fill: c.muted, w: "r", end: true });
};
const mindexCss = `
  .ask{animation:ask 9s cubic-bezier(.23,1,.32,1) infinite}
  .bar{transform-origin:28px 0;animation:bar 9s cubic-bezier(.23,1,.32,1) infinite backwards}
  .cite{animation:cite 9s cubic-bezier(.23,1,.32,1) infinite}
  .link{stroke-dasharray:300;animation:link 9s cubic-bezier(.77,0,.175,1) infinite}
  .hit{transform-origin:402px 0;animation:hit 9s cubic-bezier(.77,0,.175,1) infinite}
  @keyframes ask{0%,3%{opacity:0;transform:translateY(14px)}8%,94%{opacity:1;transform:none}99%,100%{opacity:0;transform:none}}
  @keyframes bar{0%,15%{transform:scaleX(0);opacity:1}26%,94%{transform:none;opacity:1}99%,100%{opacity:0;transform:none}}
  @keyframes cite{0%,33%{opacity:0;transform:translateY(10px)}38%,94%{opacity:1;transform:none}99%,100%{opacity:0;transform:none}}
  @keyframes link{0%,40%{stroke-dashoffset:300;opacity:1}52%,94%{stroke-dashoffset:0;opacity:1}99%,100%{stroke-dashoffset:0;opacity:0}}
  @keyframes hit{0%,50%{transform:scaleX(0);opacity:.5}60%,94%{transform:none;opacity:.5}99%,100%{transform:none;opacity:0}}
  ${still(".ask,.bar,.cite,.link,.hit{animation:none}")}`;

// LiteraryHub: a page passes five models, then plays as sound.
const jobs = ["Covers", "Safety check", "Summaries", "Plagiarism", "Audiobooks"];
const bookScene = (c, accent) =>
  `<rect y="62" width="124" height="176" rx="12" fill="${c.panel}"/>` +
  [0, 1, 2, 3, 4].map((i) => `<rect x="${[18, 34, 18, 46, 18][i]}" y="${92 + i * 26}" width="${[88, 72, 88, 60, 88][i]}" height="8" rx="4" fill="${c.fg}" opacity=".32"/>`).join("") +
  `<path d="M124 150H172M382 150H424" stroke="${c.muted}" stroke-width="2" opacity=".5"/>` +
  jobs.map((j, i) => {
    const y = 4 + i * 60;
    return `<rect x="172" y="${y}" width="210" height="50" rx="25" fill="${c.panel}"/><rect class="job" style="animation-delay:${(i * 0.88).toFixed(2)}s" x="172" y="${y}" width="210" height="50" rx="25" fill="${accent}"/>` +
      text(j, 200, y + 34, 25, { fill: c.fg, w: "r", track: -0.02 });
  }).join("") +
  [34, 74, 116, 62, 136, 92, 48, 104, 58, 30].map((h, i) => `<rect class="wave" style="animation-delay:${(-i * 0.23).toFixed(2)}s;transform-origin:0 150px" x="${430 + i * 13.4}" y="${150 - h / 2}" width="7" height="${h}" rx="3.5" fill="${accent}"/>`).join("");
const bookCss = `
  .job{opacity:0;animation:job 4.4s ease infinite}
  .wave{animation:wave 1.5s cubic-bezier(.45,0,.55,1) infinite alternate}
  @keyframes job{0%{opacity:0}8%,16%{opacity:.75}34%,100%{opacity:0}}
  @keyframes wave{from{transform:scaleY(.3)}to{transform:none}}
  ${still(".job,.wave{animation:none}")}`;

// ---------- skills ----------
function skills(theme, phone) {
  const c = themes[theme];
  const [W, H] = phone ? [640, 250] : [1200, 200];
  const size = phone ? 50 : 46;
  const rows = [
    ["Python", "Kotlin", "TypeScript", "JavaScript", "SQL", "Java", "C++", "FastAPI", "LangChain", "LangGraph", "RAG", "Celery"],
    ["React", "Next.js", "Tailwind CSS", "Jetpack Compose", "Material 3", "PostgreSQL", "Redis", "ChromaDB", "Docker", "Linux", "CI/CD"],
  ];
  let css = "", body = "";
  rows.forEach((row, r) => {
    const y = phone ? 100 + r * 88 : 85 + r * 76;
    let x = 0, one = "";
    row.forEach((s, i) => {
      one += text(s, x, y, size, { fill: r ? c.muted : c.fg, track: -0.04 });
      x += width(s, size, { track: -0.04 }) + 26;
      one += `<circle cx="${x}" cy="${y - size * 0.3}" r="5" fill="${[EMBER, c.budzy, MINDEX, BOOK][i % 4]}"/>`;
      x += 26;
    });
    css += `.r${r}{animation:r${r} ${Math.round(x / 42)}s linear infinite}@keyframes r${r}{from{transform:translateX(${r ? -Math.round(x) : 0}px)}to{transform:translateX(${r ? 0 : -Math.round(x)}px)}}`;
    body += `<g class="r${r}">${one}<g transform="translate(${Math.round(x)})">${one}</g></g>`;
  });
  save(`skills-${phone ? "phone" : "wide"}-${theme}`, W, H, c.bg, css + still(".r0,.r1{animation:none}"), body);
}

// ---------- contact ----------
function contact(theme, phone) {
  const c = themes[theme];
  const [W, H] = phone ? [640, 620] : [1200, 400];
  const X = phone ? 40 : 56, gap = 20;
  const groups = Array.from({ length: 12 }, () => []);
  for (let y = gap / 2; y < H; y += gap)
    for (let x = gap / 2; x < W; x += gap) if (phone ? y > 330 && y < 480 : x > 700) groups[Math.floor((x + y * 0.8) / 60) % 12].push([x, y]);
  const mail = "khaled.b.20251@gmail.com";
  const ms = phone ? 42 : 44, my = H - (phone ? 52 : 56);
  save(`contact-${phone ? "phone" : "wide"}-${theme}`, W, H, c.fg, `
    .d{stroke-linecap:round;stroke-width:2.5;animation:d 4.8s cubic-bezier(.45,0,.55,1) infinite}
    .u{transform-origin:${X}px 0;animation:u 4.8s cubic-bezier(.77,0,.175,1) infinite}
    @keyframes d{0%,60%,100%{stroke-width:2.5}30%{stroke-width:10}}
    @keyframes u{0%,8%{transform:scaleX(0)}34%,100%{transform:none}}
    ${still(".d,.u{animation:none}")}`,
    groups.map((g, i) => `<path class="d" style="animation-delay:${(i * 0.4 - 4.8).toFixed(1)}s" stroke="${c.bg}" opacity=".34" d="${dots(g)}"/>`).join("") +
    lines(phone ? ["Have an interesting", "engineering", "problem?"] : ["Have an interesting", "engineering problem?"], X - 2, phone ? 104 : 112, phone ? 62 : 62, 66, { fill: c.bg, track: -0.045 }) +
    text(mail, X, my, ms, { fill: c.bg, track: -0.035 }) +
    `<rect class="u" x="${X}" y="${my + 14}" width="${width(mail, ms)}" height="3" fill="${c.bg}"/>`);
}

for (const theme of ["light", "dark"])
  for (const phone of [false, true]) {
    hero(theme, phone);
    labs(theme, phone);
    strip("mindex", theme, phone, { title: "Mindex IO", role: "Lead software engineer", about: ["An AI document-chat platform.", "Ask your files a question, get", "an answer with its page."], accent: MINDEX, scene: mindexScene, css: mindexCss });
    strip("literaryhub", theme, phone, { title: "LiteraryHub", role: "Graduation project, team of four", about: ["Arabic literature, with five AI", "models from cover art to", "audiobooks."], accent: BOOK, scene: bookScene, css: bookCss });
    skills(theme, phone);
    contact(theme, phone);
  }
