import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../scripts/guixa.mjs', import.meta.url));

function fixture(t) {
    const cwd = mkdtempSync(join(tmpdir(), 'guixa checks '));
    t.after(() => rmSync(cwd, { force: true, recursive: true }));
    const git = (...args) =>
        execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    const write = (path, text) => writeFileSync(join(cwd, path), text);
    const read = (path) => readFileSync(join(cwd, path), 'utf8');
    git('init', '-q');
    write('.gitignore', '.atl/\n');
    const dir = 'skills/agent-workflow/scripts/visual';
    mkdirSync(join(cwd, dir), { recursive: true });
    write(
        dir + '/run.mjs',
        `
        const [op, file, out, base] = process.argv.slice(2);
        console.log('detail'.repeat(10000));
        console.log(JSON.stringify({op,file,out,base}));
        if (op === process.env.FAIL) process.exit(7);
    `,
    );
    git('add', '.');
    git(
        '-c',
        'user.name=Test',
        '-c',
        'user.email=t@example.org',
        'commit',
        '-qm',
        'base',
    );
    const base = git('rev-parse', 'HEAD');
    const run = (args, env = {}) =>
        spawnSync(process.execPath, [cli, ...args], {
            cwd,
            encoding: 'utf8',
            env: { ...process.env, ...env },
        });
    return { cwd, run, base, read, write, git };
}

void test('visual batches keep full logs, pin the base and resume with compact historical results', (t) => {
    const { run, base, read, write } = fixture(t);
    const result = run(['visual', base, 'lists', 'shared:preflight']);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.length < 800);
    const dir = result.stdout.match(/\.atl\/checks\/[\w-]+/)[0];
    const record = JSON.parse(read(dir + '/state.json'));
    assert.equal(record.steps.length, 4);
    assert.deepEqual(
        record.steps.map(
            (step) => JSON.parse(read(step.log).trim().split('\n').at(-1)).op,
        ),
        ['preflight', 'run', 'verify', 'preflight'],
    );
    assert.match(
        read(record.steps[0].log),
        /catalogue-landing-lists.visual.json/,
    );
    assert.ok(read(record.steps[0].log).includes(base));
    assert.match(run(['resume']).stdout, /PASS/);
    assert.ok(record.steps[0].logBytes >= 60000);
    write(dir + '/state.json', JSON.stringify({ ...record, complete: false }));
    assert.notEqual(run(['resume']).status, 0);
    write(dir + '/state.json', JSON.stringify(record));
    write('new-file', 'pending');
    const stale = run(['resume']);
    assert.notEqual(stale.status, 0);
    assert.match(stale.stdout, /STALE/);
});

void test('failures are visible, stop the batch and survive a new invocation', (t) => {
    const { run, base } = fixture(t);
    const result = run(['visual', base, 'lists', 'shared'], { FAIL: 'run' });
    assert.equal(result.status, 7);
    assert.match(result.stdout, /FAIL.*lists:run/);
    assert.doesNotMatch(result.stdout, /PASS.*verify/);
    assert.notEqual(run(['resume']).status, 0);
});

void test('validate every argument before starting work and reject symlinked storage', (t) => {
    const { run, base, cwd } = fixture(t);
    for (const args of [
        ['visual', 'main', 'lists'],
        ['visual', base, 'lists', '../x'],
        ['plan', 'lists:run'],
        ['visual', base, 'lists:wrong'],
        ['resume', '../other'],
    ])
        assert.notEqual(run(args).status, 0);
    symlinkSync(cwd, join(cwd, '.atl'), 'dir');
    assert.notEqual(run(['visual', base, 'lists']).status, 0);
});

void test('focused checks preserve database isolation and keep machine readable results', (t) => {
    const { run, write, base, read, git, cwd } = fixture(t);
    write(
        'sample.test.mjs',
        "import assert from 'node:assert'; assert.equal(process.env.DB_DATABASE,'guixa_test_dra42');",
    );
    git('add', 'sample.test.mjs');
    git(
        '-c',
        'user.name=Test',
        '-c',
        'user.email=t@example.org',
        'commit',
        '-qm',
        'test',
    );
    const head = git('rev-parse', 'HEAD');
    mkdirSync(join(cwd, '.atl'));
    write(
        '.atl/plan',
        JSON.stringify({
            changedContracts: [],
            noContractChangesReason: 'test tooling',
            tests: ['sample.test.mjs'],
        }),
    );
    const args = ['verify', '42', head, '.atl/plan'];
    const unsafe = run(args, { DB_DATABASE: 'guixa' });
    assert.notEqual(unsafe.status, 0);
    const result = run(args, {
        DB_DATABASE: '',
        DB_CONNECTION: '',
        DB_URL: '',
        DATABASE_URL: '',
    });
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const dir = result.stdout.match(/\.atl\/checks\/[\w-]+/)[0];
    const report = JSON.parse(read(dir + '/results.json'));
    assert.equal(report.head, head);
    assert.equal(report.results[0].passed, true);
    assert.notEqual(base, head);
    assert.equal(run(['resume']).status, 0);
    write('.atl/plan', '{}');
    assert.match(run(['resume']).stdout, /STALE/);
});

void test('producers briefing includes live multi-line rules and the three real fixture plans', () => {
    const cwd = fileURLToPath(new URL('../../', import.meta.url));
    const context = execFileSync(
        process.execPath,
        [cli, 'context', 'producers'],
        { cwd, encoding: 'utf8' },
    );
    assert.match(context, /ordering.md:\d+ .*R3a.*remaining stock/);
    assert.match(context, /003-role-management\/spec.md:\d+ .*R4/);
    const plan = execFileSync(
        process.execPath,
        [cli, 'plan', 'lists', 'shared', 'producers'],
        { cwd, encoding: 'utf8' },
    );
    assert.equal(plan.match(/Total: [1-9]\d* cases/g)?.length, 3);
});
