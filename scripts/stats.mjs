// Draws the contribution year as dots, from GitHub's own numbers.
// Usage: GITHUB_TOKEN=... node scripts/stats.mjs <login>
import { themes, text, dots, save } from "./kit.mjs";

const login = process.argv[2];
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount weekday}}}}repositories(first:100,privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER){nodes{languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`;
const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
  body: JSON.stringify({ query, variables: { login } }),
});
const json = await res.json();
// Fail without writing, so a bad day keeps yesterday's picture.
if (!json.data?.user) throw new Error(`GitHub answered ${res.status}: ${JSON.stringify(json.errors ?? json).slice(0, 300)}`);

const { totalContributions, weeks } = json.data.user.contributionsCollection.contributionCalendar;
const bytes = {};
for (const repo of json.data.user.repositories.nodes) for (const { size, node } of repo.languages.edges) bytes[node.name] = (bytes[node.name] ?? 0) + size;
const top = Object.entries(bytes).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name]) => name);

const LEVELS = [3, 7, 11, 15, 19];
const busy = weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)).filter(Boolean).sort((a, b) => a - b);
const level = (n) => (n ? 1 + Math.min(3, Math.floor((busy.filter((b) => b < n).length / busy.length) * 4)) : 0);

for (const theme of ["light", "dark"])
  for (const phone of [false, true]) {
    const c = themes[theme];
    const shown = phone ? weeks.slice(-26) : weeks;
    const [W, H, gap, X, top0] = phone ? [640, 440, 21.6, 40, 200] : [1200, 330, 20.9, 48, 148];
    let body = "";
    shown.forEach((week, i) => {
      const by = LEVELS.map(() => []);
      for (const d of week.contributionDays) by[level(d.contributionCount)].push([X + 10 + i * gap, top0 + 10 + d.weekday * gap]);
      by.forEach((p, l) => {
        if (p.length) body += `<path class="${l ? "g" : ""}" style="--w:${LEVELS[l]}px;animation-delay:${(i * (phone ? 0.09 : 0.045)).toFixed(2)}s" stroke="${l ? c.fg : c.muted}" stroke-width="${LEVELS[l]}" d="${dots(p)}"/>`;
      });
    });
    const total = totalContributions.toLocaleString("en-US");
    body += phone
      ? text(total, X - 2, 88, 72, { fill: c.fg, track: -0.05 }) + text("contributions in the last year", X, 134, 28, { fill: c.muted, w: "r", track: -0.015 }) + text(`Mostly ${top.slice(0, 3).join(", ")}`, X, 400, 28, { fill: c.muted, w: "r", track: -0.015 })
      : text(total, X - 2, 96, 68, { fill: c.fg, track: -0.05 }) + text("contributions in the last year", X + 176, 96, 24, { fill: c.muted, w: "r", track: -0.015 }) + text(`Mostly ${top.join(", ")}`, W - X, 96, 24, { fill: c.muted, w: "r", track: -0.015, end: true });
    save(`stats-${phone ? "phone" : "wide"}-${theme}`, W, H, c.bg, `
      path{stroke-linecap:round}
      .g{animation:g 9s cubic-bezier(.45,0,.55,1) infinite}
      @keyframes g{0%,12%,100%{stroke-width:var(--w)}6%{stroke-width:calc(var(--w)*.35)}}
      @media (prefers-reduced-motion:reduce){.g{animation:none}}`, body);
  }
console.log(`${totalContributions} contributions, ${weeks.length} weeks, languages: ${top.join(", ")}`);
