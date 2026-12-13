import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedCss, viewportPair } from '../../scripts/visual/css.mjs';
import {
    changeLines,
    entryLines,
    latestChangeEntry,
} from '../../scripts/visual/changes.mjs';

const script = fileURLToPath(
    new URL('../../scripts/visual/report-changes.mjs', import.meta.url),
);

void test('lists changed declarations with their nested selectors and thresholds', () => {
    const change = changedCss(
        ':root{--gap:1px} @media (min-width: 48rem){ .a { color: red; &:hover { top: 0 } } } .b{left:0}',
        ':root{--gap:2px} @media (min-width: 48rem){ .a { color: red; &:hover { top: 1px } } } .b{left:0}',
    );
    assert.deepEqual(change.rules, [
        { selector: '.a:hover', properties: ['top'], all: false },
    ]);
    assert.deepEqual(change.variables, ['--gap']);
    assert.deepEqual(change.thresholds.map(viewportPair), [[767, 768]]);
});

void test('measures both sides of each operator', () => {
    const pair = (operator) =>
        viewportPair({ operator, value: 600, unit: 'px' });
    assert.deepEqual(pair('>='), [599, 600]);
    assert.deepEqual(pair('<'), [599, 600]);
    assert.deepEqual(pair('<='), [600, 601]);
    assert.deepEqual(pair('>'), [600, 601]);
});

void test('reads the latest Change entry of the task only', () => {
    const entry = (name, kind, task) => ({
        name,
        text: `## ${name} · ${kind}\n\nTask: ${task}\n\n\`\`\`measured-changes\n${name}\n\`\`\`\n`,
    });
    const latest = latestChangeEntry(
        [
            entry('3', 'Change', 'T-2'),
            entry('2', 'Change', 'T-1'),
            entry('4', 'Deviation', 'T-1'),
            entry('1', 'Change', 'T-1'),
        ],
        'T-1',
    );
    assert.deepEqual([...entryLines(latest.text)], ['2']);
});

void test('reports a forced state only for what the state adds', () => {
    const before = { a: { div: { top: '0px' }, 'div:hover': { top: '0px' } } };
    const after = { a: { div: { top: '1px' }, 'div:hover': { top: '1px' } } };
    assert.deepEqual(changeLines('base', before, after), [
        'base | div | top | 0px -> 1px | a',
    ]);
});

// Two servers stand for the base and head builds of one page over a temporary repository.
async function withFixture(scenario) {
    const cwd = await mkdtemp(join(tmpdir(), 'visual-changes-test-'));
    const git = (...args) =>
        execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    const sheets = {};
    const serve = async (name) => {
        const server = createServer((req, res) => {
            res.setHeader('Content-Type', 'text/html');
            const text = new URL(req.url, 'http://x').searchParams.get('text');
            res.end(
                `<!doctype html><style>html{font-size:${(16 * text) / 100}px}${sheets[name]}</style><main><div data-test="row" class="row"><p class="first">a</p><p class="second">b</p></div></main>`,
            );
        });
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
        return server;
    };
    const base = await serve('base');
    const head = await serve('head');
    const url = (server) => `http://127.0.0.1:${server.address().port}`;
    const commit = async (css) => {
        sheets.head = css;
        await writeFile(join(cwd, 'app.css'), css);
        git('add', '.');
        git('commit', '-qm', 'style');
        return git('rev-parse', 'HEAD');
    };
    const run = (sha) =>
        new Promise((resolve, reject) => {
            const child = spawn(
                process.execPath,
                [
                    script,
                    'visual.json',
                    'out',
                    sha,
                    '--base-url',
                    url(base),
                    '--history',
                    'history',
                    '--task',
                    'T-1',
                ],
                { cwd },
            );
            let output = '';
            child.stdout.on('data', (data) => (output += data));
            child.stderr.on('data', (data) => (output += data));
            child.on('error', reject);
            child.on('exit', (code) => resolve({ code, output }));
        });
    const block = () => readFile(join(cwd, 'out/measured-changes.md'), 'utf8');
    try {
        git('init', '-q');
        git('config', 'user.email', 'test@example.com');
        git('config', 'user.name', 'Test');
        await writeFile(join(cwd, '.gitignore'), 'out/\nhistory/\n');
        await writeFile(
            join(cwd, 'visual.json'),
            JSON.stringify({
                baseUrl: url(head),
                matrix: { widths: [800], modes: ['light'], text: [100] },
                views: [
                    {
                        id: 'page',
                        path: '/',
                        root: 'main',
                        panels: 'main',
                        fonts: ['16px Arial'],
                        systemFonts: true,
                        focus: [],
                        noFocusReason: 'No controls',
                        states: [{ id: 'populated' }],
                    },
                ],
            }),
        );
        const start = async (css) => {
            sheets.base = css;
            return commit(css);
        };
        await scenario({ cwd, git, sheets, start, commit, run, block });
    } finally {
        base.close();
        head.close();
        await rm(cwd, { recursive: true, force: true });
    }
}

void test('CLI reports style and box changes and fails until the entry lists them', async () => {
    await withFixture(
        async ({ cwd, git, sheets, start, commit, run, block }) => {
            const original =
                'body{margin:0}p{margin:0;height:20px}.row{display:flex;flex-direction:column}';
            const sha = await start(original);
            const changed = await commit(
                `${original}.first{margin:0 0 10px;color:rgb(255, 0, 0)}@media (min-width: 600px){.first{color:rgb(0, 0, 255)}}`,
            );
            const first = await run(sha);
            assert.equal(first.code, 1, first.output);
            const report = await block();
            const row = 'div[data-test="row"] > p';
            // A changed property, an expanded shorthand and both sides of the threshold.
            assert.match(
                report,
                /nth-of-type\(1\) \| color \| rgb\(0, 0, 0\) -> rgb\(255, 0, 0\) \| page\/populated\/light\/100\/599\n/,
            );
            assert.match(
                report,
                /nth-of-type\(1\) \| color \| rgb\(0, 0, 0\) -> rgb\(0, 0, 255\) \| .*100\/600, .*100\/800\n/,
            );
            assert.ok(
                report.includes(
                    `${row}:nth-of-type(1) | margin-bottom | 0px -> 10px`,
                ),
            );
            // The second paragraph has no changed rule; only its box moves.
            assert.ok(
                report.includes(`base | ${row}:nth-of-type(2) | box | 0,20,`),
                report,
            );
            assert.ok(!report.includes(`${row}:nth-of-type(2) | color`));

            await mkdir(join(cwd, 'history'));
            const entry = (name, body) =>
                writeFile(
                    join(cwd, 'history', name),
                    `## ${name} · Change\n\nTask: T-1\n\n${body}`,
                );
            const lines = report.split('\n');
            const omitted = lines.find((line) => line.includes('| box |'));
            await entry(
                '1.md',
                lines.filter((line) => line !== omitted).join('\n'),
            );
            const incomplete = await run(sha);
            assert.equal(incomplete.code, 1);
            assert.ok(incomplete.output.includes(omitted), incomplete.output);
            assert.match(
                incomplete.output,
                /1 of \d+ measured changes are missing/,
            );

            await entry('2.md', report);
            const complete = await run(sha);
            assert.equal(complete.code, 0, complete.output);

            // Reverting leaves no difference from base, but the previous HEAD still differs.
            git('revert', '--no-edit', changed);
            sheets.head = original;
            const reverted = await run(sha);
            assert.equal(reverted.code, 1, reverted.output);
            assert.match(await block(), /^previous \| .* \| color \| /m);
            assert.doesNotMatch(await block(), /^base \|/m);
        },
    );
});

void test('CLI follows custom properties, forces hover and finds container thresholds', async () => {
    await withFixture(async ({ start, commit, run, block }) => {
        const styles = (accent, limit) =>
            `body{margin:0}:root{--accent:${accent}}main{container:list / inline-size}.first{color:var(--accent)}.second:hover{text-indent:${limit}}@container list (min-width: 30rem){.second{font-weight:${limit === '0px' ? 400 : 700}}}@media (min-width: 700px){.gone{top:0}}`;
        const sha = await start(styles('rgb(0, 0, 0)', '0px'));
        await commit(styles('rgb(255, 0, 0)', '4px'));
        const result = await run(sha);
        assert.equal(result.code, 1, result.output);
        const report = await block();
        assert.match(
            report,
            /nth-of-type\(1\) \| color \| rgb\(0, 0, 0\) -> rgb\(255, 0, 0\)/,
        );
        assert.match(
            report,
            /nth-of-type\(2\):hover \| text-indent \| 0px -> 4px/,
        );
        // The container is the 800px viewport's main, so it flips at exactly 480px.
        assert.match(
            report,
            /font-weight \| 400 -> 700 \| page\/populated\/light\/100\/480, page\/populated\/light\/100\/800\n/,
        );
    });
});
