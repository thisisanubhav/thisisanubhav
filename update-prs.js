import { readFileSync, writeFileSync } from "fs";

const USERNAME = process.env.GH_USERNAME;
const TOKEN = process.env.GITHUB_TOKEN;
const COUNT = 10;
const TOP_LANGS = 3;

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
  `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=${COUNT}`
);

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

const rows = [];
for (const pr of search.items) {
  const repo = pr.repository_url.split("/repos/")[1];
  const tech = await techFor(repo);
  rows.push(`| 🟣 | [${repo}#${pr.number}](${pr.html_url}) | ${pr.title} | ${tech} |`);
}

const table = ["| | Repo | Title | Tech |", "|---|---|---|---|", ...rows].join("\n");

const readme = readFileSync("README.md", "utf8");
const out = readme.replace(
  /<!-- PR-LIST:START -->[\s\S]*<!-- PR-LIST:END -->/,
  `<!-- PR-LIST:START -->\n${table}\n<!-- PR-LIST:END -->`
);
writeFileSync("README.md", out);
