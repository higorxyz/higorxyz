// Rewrites the "recently active" block of README.md with the public repos
// that received a push most recently. Runs daily in GitHub Actions
// (.github/workflows/recent-activity.yml) and works locally too:
//   node scripts/recent-activity.mjs
// No dependencies. GITHUB_TOKEN is optional (it only raises the rate limit).

import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const USER = process.env.GITHUB_USER || 'higorxyz';
const LIMIT = 5;
const START = '<!-- recent-activity:start -->';
const END = '<!-- recent-activity:end -->';
const README = new URL('../README.md', import.meta.url);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-28T…" → "Nov 28, 2026" (UTC, so the output doesn't depend on the runner). */
export const formatDate = (iso) => {
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};

const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

/** Repos worth listing: own, public, not archived, not this profile repo. */
export const pickRepos = (repos, user = USER, limit = LIMIT) =>
  repos
    .filter((repo) => !repo.fork && !repo.archived && !repo.private)
    .filter((repo) => repo.name.toLowerCase() !== user.toLowerCase())
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, limit);

/** One bullet per repo; description and language only when GitHub has them. */
export const renderList = (repos) =>
  repos.map((repo) => {
    const parts = [`[**${repo.name}**](${repo.html_url})`];
    if (repo.description && repo.description.trim()) parts.push(oneLine(repo.description));
    if (repo.language) parts.push(`\`${repo.language}\``);
    parts.push(`last push ${formatDate(repo.pushed_at)}`);
    if (repo.homepage && repo.homepage.trim()) parts.push(`[live](${repo.homepage.trim()})`);
    return `- ${parts.join(' · ')}`;
  }).join('\n');

/** Swaps whatever sits between the markers; throws if they're missing. */
export const replaceBlock = (readme, content) => {
  const start = readme.indexOf(START);
  const end = readme.indexOf(END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`README.md needs ${START} and ${END}`);
  }
  return `${readme.slice(0, start + START.length)}\n${content}\n${readme.slice(end)}`;
};

async function main() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'profile-readme-updater' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const response = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${await response.text()}`);

  const repos = pickRepos(await response.json());
  if (repos.length === 0) throw new Error('No repositories found; leaving README untouched.');

  const before = readFileSync(README, 'utf8');
  const after = replaceBlock(before, renderList(repos));
  if (after === before) {
    console.log('README already up to date.');
    return;
  }
  writeFileSync(README, after);
  console.log(`Updated with: ${repos.map((repo) => repo.name).join(', ')}`);
}

// Only runs when executed directly, so the tests can import the helpers.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
