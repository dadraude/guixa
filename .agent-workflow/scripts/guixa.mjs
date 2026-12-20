#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import {
    closeSync,
    lstatSync,
    mkdirSync,
    mkdtempSync,
    openSync,
    readFileSync,
    readdirSync,
    renameSync,
    writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkInputs } from './check-task.mjs';

const root = '.atl/checks';
const visual = 'skills/agent-workflow/scripts/visual/run.mjs';
const focused = fileURLToPath(new URL('./check-task.mjs', import.meta.url));
const aliases = new Map([
    ['lists', 'catalogue-landing-lists'],
    ['shared', 'catalogue-landing-shared'],
    ['producers', 'rest-c2-landing-producers-settings'],
]);
const usage = `guixa context producers
guixa plan MANIFEST...
guixa visual BASE_SHA MANIFEST[:preflight|run|verify|all]...
guixa verify NN BASE_SHA CHECK_PLAN_JSON
guixa resume [RUN_ID]
Use a tracked visual manifest stem or lists, shared, producers.`;

// Pull the current rule text from the authoritative files, including continuation lines.
function producerContext() {
    for (const [path, keys] of [
        ['specs/001-weekly-orders/ordering.md', ['R1b', 'R3a']],
        ['specs/001-weekly-orders/stock-wallet.md', ['R25']],
        ['specs/003-role-management/spec.md', ['R3', 'R4']],
    ]) {
        const lines = readFileSync(path, 'utf8').split(/\r?\n/);
        for (const key of keys) {
            const index = lines.findIndex((line) =>
                line.startsWith('- **' + key + '** '),
            );
            if (index < 0)
                throw new Error('Review missing reference ' + path + ' ' + key);
            let end = index + 1;
            while (lines[end]?.startsWith('  ')) end++;
            console.log(
                path + ':' + (index + 1),
                lines
                    .slice(index, end)
                    .map((line) => line.trim())
                    .join(' '),
            );
        }
    }
    console.log(
        'Risks: permissions, invitations, stock after deactivation, retained history, query counts, focus, concurrent writes and retry. See .agent-workflow/references/guixa.md',
    );
}

function batch(args, base) {
    if (!args.length) throw new Error(usage);
    return args.flatMap((arg) => {
        const match =
            /^([a-z0-9][a-z0-9-]*)(?::(preflight|run|verify|all))?$/.exec(arg);
        if (!match || (!base && match[2])) throw new Error(usage);
        const [, name, phase = 'all'] = match;
        const stem = aliases.get(name) ?? name;
        const file = 'resources/js/fixtures/' + stem + '.visual.json';
        const phases = !base
            ? ['plan']
            : phase === 'all'
              ? ['preflight', 'run', 'verify']
              : [phase];
        return phases.map((op) => ({
            label: name + ':' + op,
            args: [
                visual,
                op,
                file,
                ...(base ? ['.atl/visual/' + stem, base] : []),
            ],
        }));
    });
}

function directory(path) {
    if (!lstatSync(path, { throwIfNoEntry: false }))
        mkdirSync(path, { mode: 0o700 });
    if (!lstatSync(path).isDirectory())
        throw new Error('Expected local directory: ' + path);
}

function snapshot(base) {
    if (!/^[a-f0-9]{40}$/.test(base))
        throw new Error('Supply the full fixed base SHA');
    const { head, inputHash, dirty } = checkInputs(process.cwd(), base);
    return { head, inputHash, dirty };
}

function planHash(invocation) {
    if (invocation[0] !== 'verify') return null;
    const path = invocation[3];
    if (!lstatSync(path, { throwIfNoEntry: false })?.isFile())
        throw new Error('Missing local check plan');
    return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function stale(state) {
    const now = snapshot(state.base);
    return (
        now.head !== state.head ||
        now.inputHash !== state.inputHash ||
        now.dirty !== state.dirty ||
        planHash(state.invocation) !== state.planHash
    );
}

function summary(dir, state, outdated = stale(state)) {
    console.log(
        dir +
            ' @ ' +
            state.head.slice(0, 10) +
            ' base ' +
            state.base.slice(0, 10),
    );
    for (const step of state.steps) {
        const status =
            step.code === undefined
                ? 'INCOMPLETE'
                : step.code === 0
                  ? 'PASS'
                  : 'FAIL';
        console.log(
            status +
                ' ' +
                step.label +
                ' ' +
                (step.ms ?? '-') +
                'ms ' +
                step.log,
        );
    }
    if (state.stale || outdated) {
        console.log('STALE: candidate or plan changed. Repeat checks.');
        return 1;
    }
    if (!state.complete)
        console.log('INCOMPLETE: run still active or interrupted');
    return (
        state.steps.find((step) => step.code)?.code ?? (state.complete ? 0 : 1)
    );
}

function execute(steps, base) {
    const invocation = process.argv.slice(2);
    const state = {
        base,
        ...snapshot(base),
        steps: [],
        invocation,
        planHash: planHash(invocation),
    };
    directory('.atl');
    directory(root);
    execFileSync('git', ['check-ignore', '-q', root + '/state.json']);
    const dir = mkdtempSync(root + '/' + Date.now() + '-');
    const save = () => {
        writeFileSync(dir + '/next', JSON.stringify(state, null, 2));
        renameSync(dir + '/next', dir + '/state.json');
    };
    console.log('Starting ' + dir);
    for (const { label, args } of steps) {
        const log = dir + '/' + state.steps.length + '.log';
        const step = { label, log };
        state.steps.push(step);
        save();
        const start = Date.now();
        const fd = openSync(log, 'wx', 0o600);
        const json =
            args[0] === focused
                ? openSync(dir + '/results.json', 'wx', 0o600)
                : null;
        try {
            const result = spawnSync(process.execPath, args, {
                stdio: ['ignore', json ?? fd, fd],
                shell: false,
            });
            if (result.error) writeFileSync(fd, result.error.message);
            step.code = result.status ?? 1;
            step.ms = Date.now() - start;
        } finally {
            if (json !== null) closeSync(json);
            closeSync(fd);
        }
        step.logBytes = lstatSync(log).size;
        save();
        if (step.code) break;
    }
    state.stale = stale(state);
    state.complete = true;
    save();
    return summary(dir, state, state.stale);
}

function main([command, ...args]) {
    if (command === '--help') {
        console.log(usage);
        return 0;
    }
    if (
        execFileSync('git', ['rev-parse', '--show-prefix'], {
            encoding: 'utf8',
        }).trim()
    )
        throw new Error('Run from the worktree root');
    if (command === 'plan') {
        for (const step of batch(args)) {
            const result = spawnSync(process.execPath, step.args, {
                stdio: 'inherit',
            });
            if (result.status !== 0) return result.status ?? 1;
        }
        return 0;
    }
    if (command === 'context' && args.length === 1 && args[0] === 'producers') {
        producerContext();
        return 0;
    }
    if (command === 'resume') {
        for (const path of ['.atl', root])
            if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory())
                throw new Error('No local verification runs');
        const id = args[0] ?? readdirSync(root).sort().at(-1);
        if (!id || args.length > 1 || !/^\d+-[a-zA-Z0-9]+$/.test(id))
            throw new Error('No matching verification run');
        const dir = root + '/' + id;
        if (!lstatSync(dir).isDirectory())
            throw new Error('Invalid run directory');
        return summary(
            dir,
            JSON.parse(readFileSync(dir + '/state.json', 'utf8')),
        );
    }
    if (command === 'visual') {
        const base = args.shift();
        return execute(batch(args, base), base);
    }
    if (command === 'verify' && args.length === 3 && /^\d+$/.test(args[0])) {
        return execute(
            [{ label: 'focused', args: [focused, ...args, '--json'] }],
            args[1],
        );
    }
    throw new Error(usage);
}

try {
    process.exitCode = main(process.argv.slice(2));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
