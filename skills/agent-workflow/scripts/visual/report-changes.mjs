// Reports every computed style and box change caused by a task's CSS, and fails when the task's
// latest Change entry leaves one out.
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openChrome } from './chrome.mjs';
import { expandMatrix } from './coverage.mjs';
import { prepareCase } from './fixture.mjs';
import { changedCss, mergeChanges, viewportPair } from './css.mjs';
import { containerState, findConsumers, readStyles } from './probe.mjs';
import {
    changeLines,
    entryLines,
    fencedBlock,
    latestChangeEntry,
} from './changes.mjs';

const usage =
    'Usage: node report-changes.mjs <manifest.json> <output-directory> <fixed-base-sha> --base-url URL --history DIR --task ID';
const scanRange = { from: 320, to: 1920, step: 16 };

const git = (...args) =>
    execFileSync('git', args, {
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe'],
    });

function cssChanges(from, to) {
    const show = (commit, path) => {
        try {
            return git('show', `${commit}:${path}`);
        } catch {
            return '';
        }
    };
    const paths = git('diff', '--name-only', '--no-renames', from, to)
        .split('\n')
        .filter((path) => path.endsWith('.css'));
    return paths.map((path) => changedCss(show(from, path), show(to, path)));
}

const evaluate = (browser, probe, argument) =>
    browser.evaluate(`(${probe.toString()})(${JSON.stringify(argument)})`);

const frames = (browser) =>
    browser.evaluate(
        'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    );

async function resize(browser, manifest, width) {
    await browser.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: manifest.height ?? 900,
        deviceScaleFactor: 1,
        mobile: false,
    });
    await frames(browser);
}

// Container widths do not follow from the query, so look for the viewports where it flips.
async function containerWidths(browser, manifest, item, threshold) {
    await prepareCase(browser, manifest, { ...item, width: scanRange.to });
    const at = async (width) => {
        await resize(browser, manifest, width);
        return JSON.stringify(
            await evaluate(browser, containerState, threshold),
        );
    };
    const widths = [];
    let low = scanRange.from;
    let lowState = await at(low);
    for (
        let high = low + scanRange.step;
        high <= scanRange.to;
        high += scanRange.step
    ) {
        const highState = await at(high);
        if (highState !== lowState) {
            let left = low;
            let right = high;
            while (right - left > 1) {
                const middle = Math.floor((left + right) / 2);
                if ((await at(middle)) === lowState) left = middle;
                else right = middle;
            }
            // A container appearing or vanishing is not a flip of the threshold.
            const before = JSON.parse(await at(left));
            const after = JSON.parse(await at(right));
            if (
                before.length === after.length &&
                before.some((passes, index) => passes !== after[index])
            )
                widths.push(left, right);
        }
        low = high;
        lowState = highState;
    }
    return widths;
}

async function forceState(browser, pseudoClasses) {
    const { root } = await browser.send('DOM.getDocument', { depth: -1 });
    await browser.send('CSS.enable');
    const { nodeIds } = await browser.send('DOM.querySelectorAll', {
        nodeId: root.nodeId,
        selector: '*',
    });
    for (const nodeId of nodeIds)
        await browser.send('CSS.forcePseudoState', {
            nodeId,
            forcedPseudoClasses: pseudoClasses,
        });
    await browser.evaluate(
        'document.getAnimations().forEach(animation => { try { animation.finish(); } catch {} })',
    );
    await frames(browser);
}

async function readCase(browser, manifest, item, rules) {
    await prepareCase(browser, manifest, item);
    const resting = await evaluate(browser, readStyles, rules);
    const elements = { ...resting.elements };
    const forced = new Set(
        rules.flatMap((rule) =>
            [
                ...rule.selector.matchAll(
                    /:(hover|focus-visible|focus-within|focus|active)(?![\w-])/g,
                ),
            ].map(([, state]) => state),
        ),
    );
    if (forced.size) await browser.send('DOM.enable');
    for (const state of forced) {
        await forceState(browser, [state]);
        const read = await evaluate(browser, readStyles, rules);
        for (const [element, values] of Object.entries(read.elements))
            elements[`${element}:${state}`] = values;
        await forceState(browser, []);
    }
    return { elements, unmatched: resting.unmatched };
}

async function measure(manifest, baseUrl, change) {
    const base = { ...manifest, baseUrl };
    const groups = new Map();
    for (const item of expandMatrix(manifest)) {
        const id = `${item.view.id}/${item.state.id}/${item.mode}/${item.text}`;
        const group = groups.get(id) ?? { item, widths: new Set() };
        group.widths.add(item.width);
        groups.set(id, group);
    }
    const media = change.thresholds.filter(({ type }) => type === 'media');
    const containers = change.thresholds.filter(
        ({ type }) => type === 'container',
    );
    const snapshot = { base: {}, head: {} };
    const unreached = new Set(containers);
    const matched = new Set();
    const selectors = new Set();
    const browser = await openChrome();
    try {
        for (const [id, { item, widths }] of groups) {
            for (const threshold of media)
                for (const width of viewportPair(threshold)) widths.add(width);
            for (const threshold of containers)
                for (const side of [base, manifest]) {
                    const found = await containerWidths(
                        browser,
                        side,
                        item,
                        threshold,
                    );
                    if (found.length) unreached.delete(threshold);
                    for (const width of found) widths.add(width);
                }
            for (const width of [...widths].sort((a, b) => a - b)) {
                const current = { ...item, width };
                const rules = [...change.rules];
                if (change.variables.length)
                    for (const side of [base, manifest]) {
                        await prepareCase(browser, side, current);
                        rules.push(
                            ...(await evaluate(
                                browser,
                                findConsumers,
                                change.variables,
                            )),
                        );
                    }
                for (const rule of rules) selectors.add(rule.selector);
                for (const [name, side] of [
                    ['base', base],
                    ['head', manifest],
                ]) {
                    const read = await readCase(browser, side, current, rules);
                    snapshot[name][`${id}/${width}`] = read.elements;
                    for (const rule of rules)
                        if (!read.unmatched.includes(rule.selector))
                            matched.add(rule.selector);
                }
            }
            console.log(`measured: ${id} at ${[...widths].join(', ')}`);
        }
    } finally {
        await browser.close();
    }
    const unmeasured = [
        ...change.unmeasured,
        ...[...unreached].map(
            ({ name, operator, value, unit }) =>
                `container ${name || '(unnamed)'} width ${operator} ${value}${unit} never flips`,
        ),
        ...[...selectors]
            .filter((selector) => !matched.has(selector))
            .map((selector) => `no element matches ${selector}`),
    ];
    if (change.variables.length && !selectors.size)
        unmeasured.push(`no rule reads ${change.variables.join(', ')}`);
    return { ...snapshot, unmeasured };
}

async function readJson(path) {
    try {
        return JSON.parse(await readFile(path, 'utf8'));
    } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
    }
}

async function historyEntries(directory) {
    const names = await readdir(directory).catch(() => []);
    return Promise.all(
        names
            .filter((name) => name.endsWith('.md'))
            .map(async (name) => ({
                name,
                text: await readFile(resolve(directory, name), 'utf8'),
            })),
    );
}

async function main() {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            'base-url': { type: 'string' },
            history: { type: 'string' },
            task: { type: 'string' },
        },
    });
    const [manifestName, outputName, baseSha] = positionals;
    const baseUrl = values['base-url'];
    if (!baseSha || !baseUrl || !values.history || !values.task)
        throw new Error(usage);
    if (!/^[a-f0-9]{40}$/.test(baseSha))
        throw new Error('Fixed base must be a full 40-character commit SHA');
    if (!/^[\w-]+$/.test(values.task)) throw new Error('Invalid task id');
    if (git('status', '--porcelain', '--untracked-files=no').trim())
        throw new Error('Commit tracked changes before measuring');
    const output = resolve(outputName);
    await mkdir(output, { recursive: true });
    try {
        git('check-ignore', '-q', output);
    } catch {
        throw new Error('Output must be an ignored task artifact directory');
    }
    const head = git('rev-parse', 'HEAD').trim();
    const stored = await readJson(resolve(output, 'measured.json'));
    // Rerunning at one commit must not hide what that commit changed.
    const previous =
        stored?.current.head === head ? stored.previous : stored?.current;
    const change = mergeChanges([
        ...cssChanges(baseSha, head),
        ...(previous ? cssChanges(previous.head, head) : []),
    ]);
    let lines = [];
    if (
        change.rules.length ||
        change.variables.length ||
        change.unmeasured.length
    ) {
        const manifest = await readJson(resolve(manifestName));
        if (!manifest) throw new Error(`Missing manifest: ${manifestName}`);
        const measured = await measure(manifest, baseUrl, change);
        lines = [
            ...changeLines('base', measured.base, measured.head),
            ...(previous
                ? changeLines('previous', previous.snapshot, measured.head)
                : []),
            ...measured.unmeasured.map((reason) => `unmeasured | ${reason}`),
        ];
        await writeFile(
            resolve(output, 'measured.json'),
            JSON.stringify({
                current: { head, snapshot: measured.head },
                previous: previous ?? null,
            }),
        );
    }
    await writeFile(resolve(output, 'measured-changes.md'), fencedBlock(lines));
    if (!lines.length) {
        console.log('No measured CSS change');
        return;
    }
    const entry = latestChangeEntry(
        await historyEntries(values.history),
        values.task,
    );
    const listed = entryLines(entry?.text ?? '');
    const missing = lines.filter((line) => !listed.has(line));
    if (!missing.length) {
        console.log(
            `All ${lines.length} measured changes are in ${entry.name}`,
        );
        return;
    }
    console.log(missing.join('\n'));
    throw new Error(
        `${missing.length} of ${lines.length} measured changes are missing from ${entry ? entry.name : `a Change entry for ${values.task}`}. Add a new Change entry with the block in ${resolve(output, 'measured-changes.md')}`,
    );
}

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
