import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { failedCases, redProof } from '../scripts/red-proof.mjs';

const root = mkdtempSync(join(tmpdir(), 'red-proof-test-'));
after(() => rmSync(root, { recursive: true, force: true }));
const source =
    'export const clamp = (n) => {\n  if (n > 9) return 9;\n  if (n < 0) return 0;\n  return n;\n};\n';
writeFileSync(join(root, 'clamp.mjs'), source);
writeFileSync(
    join(root, 'clamp.test.mjs'),
    "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { clamp } from './clamp.mjs';\ntest('caps at 9', () => assert.equal(clamp(12), 9));\n",
);
writeFileSync(join(root, 'broken.test.mjs'), "throw new Error('x');\n");

const proof = (find, extra = {}) => ({
    name: 'p',
    file: 'clamp.mjs',
    find,
    test: 'clamp.test.mjs',
    ...extra,
});

void test('tells protected code from code no test holds, and leaves the worktree alone', () => {
    const results = redProof(root, [
        proof('  if (n > 9) return 9;\n'),
        proof('  if (n < 0) return 0;\n'),
        proof('n > 9', { replace: 'n > 99' }),
    ]);
    assert.deepEqual(
        results.map((r) => r.result),
        ['red', 'survived', 'red'],
    );
    assert.match(results[0].detail, /caps at 9/);
    assert.equal(readFileSync(join(root, 'clamp.mjs'), 'utf8'), source);
});

void test('a proof that cannot prove anything is invalid', () => {
    const results = redProof(root, [
        proof('not there'),
        proof('return'),
        proof('  if (n > 9) return 9;\n', { test: 'broken.test.mjs' }),
        proof('(n) => {'),
        proof('x', { file: '../outside.mjs' }),
        proof('  if (n > 9) return 9;\n', { test: 'clamp.txt' }),
    ]);
    assert.deepEqual(
        results.map((r) => r.result),
        Array(6).fill('invalid'),
    );
    assert.match(results[3].detail, /does not parse/);
});

void test('a file that did not load has no failed cases', () => {
    const failure = '<failure message="x"/></testcase>';
    const cases = (junit) => failedCases(junit, 'a/b.spec.ts');
    assert.deepEqual(cases('<testsuite errors="1"/>'), []);
    assert.deepEqual(
        cases(`<testcase classname="c" name="a/b.spec.ts">${failure}`),
        [],
    );
    assert.deepEqual(
        cases(
            `<testcase name="ok"/><testcase classname="c" name="bad">${failure}`,
        ),
        ['bad'],
    );
});
