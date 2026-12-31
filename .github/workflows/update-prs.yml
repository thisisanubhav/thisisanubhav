import { readFileSync, writeFileSync } from "fs";

const USERNAME = process.env.GH_USERNAME;
const TOKEN = process.env.GITHUB_TOKEN;
const COUNT = 10;       // rows to show
const PER_REPO = 99;    // max PRs per repo (99 = no cap, pure chronological)
const TOP_LANGS = 3;

// language -> shields badge color + simple-icons logo (matches your Toolkit style)
const LANG = {
  TypeScript: { color: "3178C6", logo: "typescript" },
  JavaScript: { color: "F7DF1E", logo: "javascript", logoColor: "black" },
  Go: { color: "00ADD8", logo: "go" },
  Rust: { color: "000000", logo: "rust" },
  Python: { color: "3776AB", logo: "python" },
  Swift: { color: "FA7343", logo: "swift" },
  Java: { color: "ED8B00", logo: "openjdk" },
  Kotlin: { color: "7F52FF", logo: "kotlin" },
  C: { color: "00599C", logo: "c" },
  "C++": { color: "00599C", logo: "cplusplus" },
  "C#": { color: "239120", logo: "csharp" },
  Ruby: { color: "CC342D", logo: "ruby" },
  PHP: { color: "777BB4", logo: "php" },
  Shell: { color: "4EAA25", logo: "gnubash" },
  HTML: { color: "E34F26", logo: "html5" },
  CSS: { color: "1572B6", logo: "css3" },
  Dockerfile: { color: "2496ED", logo: "docker" },
  PowerShell: { color: "5391FE", logo: "powershell" },
};

// conventional-commit type -> tag color
const ROLE = {
  feat: "22C55E",
  fix: "EF4444",
  chore: "6B7280",
  docs: "3B82F6",
  refactor: "A855F7",
  perf: "14B8A6",
  test: "EAB308",
  style: "EC4899",
  ci: "0EA5E9",
  build: "F97316",
};

const enc = (s) =>
  s.replace(/-/g, "--").replace(/_/g, "__").replace(/ /g, "%20").replace(/\+/g, "%2B").replace(/#/g, "%23");

function langBadge(lang) {
  const m = LANG[lang] || { color: "555555" };
  const logo = m.logo ? `&logo=${m.logo}` : "";
  const logoColor = `&logoColor=${m.logoColor || "white"}`;
  return `![${lang}](https://img.shields.io/badge/${enc(lang)}-${m.color}?style=flat-square${logo}${logoColor})`;
}

function splitRole(title) {
  const m = title.match(/^(\w+)(?:\([^)]*\))?:\s*(.*)$/);
  if (m && ROLE[m[1].toLowerCase()]) return { role: m[1].toLowerCase(), text: m[2] };
  return { role: null, text: title };
}

function roleTag(role) {
  if (!role) return "";
  return `![${role}](https://img.shields.io/badge/${role}-${ROLE[role]}?style=flat-square) `;
}

const gh = (url) =>
  fetch(url, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": USERNAME,
    },
  }).then((r) => r.json());

const q = `type:pr author:${USERNAME} is:merged -user:${USERNAME}`;
const search = await gh(
  `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=50`
);

const seen = new Map();
const picked = [];
for (const pr of search.items) {
  const repo = pr.repository_url.split("/repos/")[1];
  const n = seen.get(repo) || 0;
  if (n >= PER_REPO) continue;
  seen.set(repo, n + 1);
  picked.push({ pr, repo });
  if (picked.length >= COUNT) break;
}

const langCache = new Map();
async function techFor(repo) {
  if (!langCache.has(repo)) {
    const langs = await gh(`https://api.github.com/repos/${repo}/languages`);
    const top = Object.entries(langs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_LANGS)
      .map(([name]) => langBadge(name));
    langCache.set(repo, top.join(" ") || "—");
  }
  return langCache.get(repo);
}

const rows = [];
for (const { pr, repo } of picked) {
  const tech = await techFor(repo);
  const { role, text } = splitRole(pr.title);
  rows.push(
    `| **[${repo}](https://github.com/${repo})** #${pr.number} | ${roleTag(role)}[${text}](${pr.html_url}) | ${tech} |`
  );
}

const headline = `**🧩 ${search.total_count} PRs merged into open-source projects**`;
const table = ["| Project | Contribution | Stack |", "|:--|:--|:--|", ...rows].join("\n");
const block = `${headline}\n\n${table}`;

const readme = readFileSync("README.md", "utf8");
const out = readme.replace(
  /<!-- PR-LIST:START -->[\s\S]*<!-- PR-LIST:END -->/,
  `<!-- PR-LIST:START -->\n${block}\n<!-- PR-LIST:END -->`
);
writeFileSync("README.md", out);
