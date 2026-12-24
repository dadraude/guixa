// Red-proof: checks that each protection a task lists is held by a test. For every proof it removes the named code in
// a throwaway copy of the worktree and expects the named test to fail. The worktree itself is never changed.
// Run it through the guarded wrapper, so PHP tests use the task database:
//   node .agent-workflow/scripts/task-command.mjs NN -- node .agent-workflow/scripts/red-proof.mjs [proofs.json]
// proofs.json (default .atl/proofs.json): [{ "name": "R7 closed cycle guard", "file": "src/…/Cycle.php",
//   "find": "<exact code, once in the file>", "replace": "<optional, default: nothing>", "test": "tests/…Test.php" }]
// Tests: .php (artisan test), .spec.ts (vp test) and .test.mjs (node --test).
import { spawnSync } from 'node:child_process';
import {
    constants,
    cpSync,
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TIMEOUT_MS = 5 * 60 * 1000;
// vendor is copied, not linked: Composer resolves src/ and app/ from its real path, which would test the original code.
const LINKED = ['node_modules'];
const SKIPPED = ['.git', '.atl', ...LINKED];

const RUNNERS = [
    { pattern: /\.php$/, command: ['php', 'artisan', 'test', '--log-junit'] },
    {
        pattern: /\.spec\.ts$/,
        command: ['node_modules/.bin/vp', 'test', 'run', '--reporter=junit'],
    },
    {
        pattern: /\.test\.mjs$/,
        command: [process.execPath, '--test', '--test-reporter=junit'],
    },
];

function commandFor(test, report) {
    const runner = RUNNERS.find(({ pattern }) => pattern.test(test));
    if (!runner) return null;
    if (test.endsWith('.php')) return [...runner.command, report, test];
    if (test.endsWith('.ts'))
        return [...runner.command, `--outputFile=${report}`, test];
    return [...runner.command, `--test-reporter-destination=${report}`, test];
}

// Names of the test cases that failed. A file that never loaded is no proof: Pest reports no case for it, and Vitest
// and Node report one named after the file.
export function failedCases(junit, test) {
    return [
        ...junit.matchAll(
            /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g,
        ),
    ]
        .filter(([, , body]) => /<(failure|error)\b/.test(body ?? ''))
        .map(
            ([, attributes]) => attributes.match(/(?:^|\s)name="([^"]*)"/)?.[1],
        )
        .filter((name) => name && !name.endsWith(test));
}

function runTest(root, test) {
    const report = join(root, '.red-proof.xml');
    rmSync(report, { force: true });
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT; // set when this script runs under node --test, and would hide the inner result
    const [executable, ...args] = commandFor(test, report);
    const run = spawnSync(executable, args, {
        cwd: root,
        env,
        encoding: 'utf8',
        timeout: TIMEOUT_MS,
    });
    const junit = existsSync(report) ? readFileSync(report, 'utf8') : '';
    return {
        passed: run.status === 0 && /<testcase\b/.test(junit),
        failed: failedCases(junit, test),
        timedOut: run.error?.code === 'ETIMEDOUT',
    };
}

function parses(path) {
    if (path.endsWith('.php'))
        return spawnSync('php', ['-l', path]).status === 0;
    if (/\.m?js$/.test(path))
        return spawnSync(process.execPath, ['--check', path]).status === 0;
    return true; // .ts and .vue: a file that does not compile fails no test case, see prove()
}

function prove(root, proof, baseline) {
    const verdict = (result, detail) => ({ name: proof.name, result, detail });
    if (!proof.find || !proof.file || !proof.test)
        return verdict('invalid', 'needs file, find and test');
    if (!commandFor(proof.test, ''))
        return verdict('invalid', `no runner for ${proof.test}`);
    const path = resolve(root, proof.file);
    if (relative(root, path).startsWith('..'))
        return verdict('invalid', 'file is outside the worktree');
    if (LINKED.includes(relative(root, path).split('/')[0]))
        return verdict('invalid', 'file is in a linked folder');
    if (!existsSync(path))
        return verdict('invalid', `cannot read ${proof.file}`);
    const source = readFileSync(path, 'utf8');
    const count = source.split(proof.find).length - 1;
    if (count !== 1)
        return verdict(
            'invalid',
            `"find" is ${count} times in ${proof.file}, expected once`,
        );
    if (!baseline.has(proof.test))
        baseline.set(proof.test, runTest(root, proof.test).passed);
    if (!baseline.get(proof.test))
        return verdict(
            'invalid',
            `${proof.test} does not pass without the change`,
        );
    try {
        writeFileSync(
            path,
            source.replace(proof.find, () => proof.replace ?? ''),
        );
        if (!parses(path))
            return verdict(
                'invalid',
                'the code does not parse without it, so any test would fail',
            );
        const { passed, failed, timedOut } = runTest(root, proof.test);
        if (passed) return verdict('survived', `${proof.test} still passes`);
        if (timedOut) return verdict('red', 'timed out');
        if (!failed.length)
            return verdict(
                'invalid',
                'no test case failed: the test file did not run',
            );
        return verdict('red', failed.slice(0, 2).join(' | '));
    } finally {
        writeFileSync(path, source);
    }
}

function skipped(root, source) {
    const [top] = relative(root, source).split('/');
    return SKIPPED.includes(top) || /^\.env(\.|$)/.test(top);
}

export function redProof(root, proofs) {
    const copy = mkdtempSync(join(tmpdir(), 'red-proof-'));
    try {
        cpSync(root, copy, {
            recursive: true,
            verbatimSymlinks: true,
            mode: constants.COPYFILE_FICLONE,
            filter: (source) => !skipped(root, source),
        });
        for (const folder of LINKED)
            if (existsSync(join(root, folder)))
                symlinkSync(join(root, folder), join(copy, folder));
        const baseline = new Map();
        return proofs.map((proof) => prove(copy, proof, baseline));
    } finally {
        rmSync(copy, { recursive: true, force: true });
    }
}

if (
    process.argv[1] &&
    resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
    const list = resolve(root, process.argv[2] ?? '.atl/proofs.json');
    const proofs = JSON.parse(readFileSync(list, 'utf8'));
    if (!Array.isArray(proofs) || !proofs.length) {
        console.error('red-proof: no proofs listed');
        process.exit(2);
    }
    const results = redProof(root, proofs);
    for (const { name, result, detail } of results)
        console.log(`${result.padEnd(8)} ${name}: ${detail}`);
    const red = results.filter(({ result }) => result === 'red').length;
    console.log(`${red} of ${results.length} red`);
    process.exit(red === results.length ? 0 : 1);
}
