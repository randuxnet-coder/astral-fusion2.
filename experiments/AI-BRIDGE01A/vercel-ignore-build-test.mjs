import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/vercel-ignore-build.mjs');
const releaseSha = 'e9fa325ad0a29cf31dde52435cd7604e762e2354';
const cases = [
  { name: 'experiment branch builds only as Preview', env: 'preview', ref: 'experiments/ai-bridge01e-menu-diagnostics02', sha: 'a'.repeat(40), expected: 1 },
  { name: 'experiment branch is skipped in Production', env: 'production', ref: 'experiments/ai-bridge01e-menu-diagnostics02', sha: 'a'.repeat(40), expected: 0 },
  { name: 'exact approved release builds in Production', env: 'production', ref: 'release/user01-candidate', sha: releaseSha, expected: 1 },
  { name: 'exact approved release may build in Preview', env: 'preview', ref: 'release/user01-candidate', sha: releaseSha, expected: 1 },
  { name: 'changed release commit is skipped', env: 'production', ref: 'release/user01-candidate', sha: 'b'.repeat(40), expected: 0 },
  { name: 'unapproved branch is skipped in Preview', env: 'preview', ref: 'feature/unapproved', sha: 'c'.repeat(40), expected: 0 },
  { name: 'unapproved branch is skipped in Production', env: 'production', ref: 'feature/unapproved', sha: 'c'.repeat(40), expected: 0 },
  { name: 'missing deployment context is skipped', env: '', ref: '', sha: '', expected: 0 },
];

for (const test of cases) {
  const result = spawnSync(process.execPath, [script], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, VERCEL_ENV: test.env, VERCEL_GIT_COMMIT_REF: test.ref, VERCEL_GIT_COMMIT_SHA: test.sha },
  });
  assert.equal(result.error, undefined, test.name + ': process launch failed');
  assert.equal(result.status, test.expected, test.name + ': unexpected exit status; stderr=' + result.stderr);
}
console.log('Vercel ignored-build gate: ' + cases.length + '/' + cases.length + ' cases PASS');
