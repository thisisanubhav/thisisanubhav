import { readFileSync, writeFileSync } from "fs";

const USERNAME = process.env.GH_USERNAME;
const TOKEN = process.env.GITHUB_TOKEN;
const COUNT = 10;       // rows to show
const PER_REPO = 99;    // max PRs per repo (99 = no cap, pure chronological)
const TOP_LANGS = 3;
const LOGO_SIZE = 28;   // org logo width in px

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
      .map(([name]) => name);
    langCache.set(repo, top.join(", ") || "—");
  }
  return langCache.get(repo);
}

function orgLogo(repo) {
  const owner = repo.split("/")[0];
  return `<a href="https://github.com/${owner}"><img src="https://github.com/${owner}.png?size=${LOGO_SIZE * 2}" width="${LOGO_SIZE}" alt="${owner}"/></a>`;
}

const rows = [];
for (const { pr, repo } of picked) {
  const tech = await techFor(repo);
  rows.push(`| ${orgLogo(repo)} | [${repo}#${pr.number}](${pr.html_url}) | ${pr.title} | ${tech} |`);
}

const table = ["| | Repo | Title | Tech |", "|:-:|:--|:--|:--|", ...rows].join("\n");

const readme = readFileSync("README.md", "utf8");
const out = readme.replace(
  /<!-- PR-LIST:START -->[\s\S]*<!-- PR-LIST:END -->/,
  `<!-- PR-LIST:START -->\n${table}\n<!-- PR-LIST:END -->`
);
writeFileSync("README.md", out);
