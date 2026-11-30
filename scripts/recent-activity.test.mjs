// node --test scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, pickRepos, renderList, replaceBlock } from './recent-activity.mjs';

const repo = (name, pushed_at, extra = {}) => ({
  name,
  pushed_at,
  html_url: `https://github.com/higorxyz/${name}`,
  description: `${name} description`,
  language: 'TypeScript',
  homepage: '',
  fork: false,
  archived: false,
  private: false,
  ...extra
});

test('formatDate uses UTC', () => {
  assert.equal(formatDate('2026-11-28T23:59:00Z'), 'Nov 28, 2026');
  assert.equal(formatDate('2026-01-01T00:00:00Z'), 'Jan 1, 2026');
});

test('pickRepos drops forks, archived and the profile repo, newest push first', () => {
  const picked = pickRepos([
    repo('old', '2025-01-01T00:00:00Z'),
    repo('higorxyz', '2026-11-29T00:00:00Z'),
    repo('forked', '2026-11-29T00:00:00Z', { fork: true }),
    repo('archived', '2026-11-29T00:00:00Z', { archived: true }),
    repo('new', '2026-11-28T00:00:00Z')
  ], 'higorxyz', 5);
  assert.deepEqual(picked.map((r) => r.name), ['new', 'old']);
});

test('pickRepos respects the limit', () => {
  const many = Array.from({ length: 8 }, (_, i) => repo(`r${i}`, `2026-11-0${i + 1}T00:00:00Z`));
  assert.equal(pickRepos(many, 'higorxyz', 5).length, 5);
});

test('renderList shows description, language and live link only when they exist', () => {
  const [eco, clever] = renderList([
    repo('ecoTrack', '2026-11-28T00:00:00Z', { homepage: 'https://ecotrack1.vercel.app', description: 'Energy\n dashboard' }),
    repo('CleverBudget', '2026-11-20T00:00:00Z', { description: null, language: null })
  ]).split('\n');
  assert.equal(
    eco,
    '- [**ecoTrack**](https://github.com/higorxyz/ecoTrack) · Energy dashboard · `TypeScript` · last push Nov 28, 2026 · [live](https://ecotrack1.vercel.app)'
  );
  assert.equal(clever, '- [**CleverBudget**](https://github.com/higorxyz/CleverBudget) · last push Nov 20, 2026');
});

test('replaceBlock swaps only what is between the markers', () => {
  const readme = 'before\n<!-- recent-activity:start -->\nold\n<!-- recent-activity:end -->\nafter';
  assert.equal(
    replaceBlock(readme, 'new'),
    'before\n<!-- recent-activity:start -->\nnew\n<!-- recent-activity:end -->\nafter'
  );
  assert.throws(() => replaceBlock('no markers', 'x'), /needs/);
});
