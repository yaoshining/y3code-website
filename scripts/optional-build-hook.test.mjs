import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// Exercise the actual receiving workflow step without a real hook or network.
const workflow = readFileSync(new URL('../.github/workflows/receive-release.yml', import.meta.url), 'utf8');
const block = workflow.split('      - name: Optional explicitly configured EdgeOne build hook\n')[1];
assert.ok(block, 'optional hook step must exist');
const script = block.split('        run: |\n')[1];
assert.ok(script, 'optional hook step must include a shell script');
function run(hook) {
  const mock = 'curl() { printf "MOCK:%s\\n" "$*" >&2; }\n';
  const env = {...process.env, BUILD_HOOK: hook};
  return spawnSync('bash', ['-e', '-c', mock + script], { encoding: 'utf8', env });
}
test('no hook is a successful no-op (Git integration)', () => {
  const result = run('');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /relying on EdgeOne Git integration/);
  assert.doesNotMatch(result.stderr, /MOCK:/);
});
test('an explicitly configured hook performs only the intended POST', () => {
  const result = run('https://example.invalid/deploy-hook');
  assert.equal(result.status, 0);
  assert.match(result.stderr, /MOCK:.*--proto =https.*-X POST https:\/\/example\.invalid\/deploy-hook/);
});
