import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
    applyEvent,
    compatibleTranslations,
    recoveryStatus,
} from '../scripts/state.mjs';
const initialize = (owner = {}, at) =>
    applyEvent(owner, {
        type: 'initialize',
        evidence: 'New admission, no earlier attempts',
        counters: { substantive: 0, mechanical: 0, product: {}, recovery: {} },
        at,
    });
const failure = (classification, mechanism = 'fixture-ready') => ({
    type: 'failure',
    classification,
    mechanism,
    stage: 'visual',
});
const recovery = (mechanism = 'fixture-ready') => ({
    type: 'recovery',
    stage: 'visual',
    classification: 'harness',
    mechanism,
    diagnosis: 'Selector is stale',
    reproduction: 'Focused selector probe failed',
    evidence: 'Selector corrected and focused probe rerun',
});
const result = (mechanism, outcome) => ({
    type: 'recovery-result',
    stage: 'visual',
    classification: 'harness',
    mechanism,
    outcome,
    evidence: `Focused probe ${outcome}`,
});
void test('recovery status preserves a successful focused correction before a later full failure', () => {
    let owner = initialize();
    owner = applyEvent(owner, failure('harness', 'untracked-manifest'));
    owner = applyEvent(owner, recovery('untracked-manifest'));
    owner = applyEvent(owner, result('untracked-manifest', 'success'));
    owner = applyEvent(owner, failure('harness', 'clipped-header'));
    owner = applyEvent(owner, recovery('clipped-header'));
    owner = applyEvent(owner, result('clipped-header', 'failure'));
    owner = applyEvent(owner, recovery('clipped-header'));
    owner = applyEvent(owner, result('clipped-header', 'success'));
    owner = applyEvent(owner, failure('harness', 'clipped-header'));
    const before = structuredClone(owner);
    const status = recoveryStatus(owner, 'visual', 'clipped-header');
    assert.deepEqual(owner, before);
    assert.equal(status.canRetry, true);
    assert.equal(status.reason, 'allowed');
    assert.equal(status.failures, 1);
    assert.equal(status.stageAttempts, 3);
    assert.equal(status.pending, null);
    assert.equal(status.blocker, null);
    owner = applyEvent(owner, recovery('clipped-header'));
    assert.equal(
        recoveryStatus(owner, 'visual', 'clipped-header').reason,
        'pending',
    );
});

void test('recovery status reports exhausted and legacy boundaries without mutation', () => {
    let owner = applyEvent(initialize(), failure('harness'));
    assert.equal(
        recoveryStatus(owner, 'visual', 'fixture-ready').canRetry,
        true,
    );
    for (let index = 0; index < 2; index++) {
        owner = applyEvent(owner, recovery());
        owner = applyEvent(owner, result('fixture-ready', 'failure'));
    }
    const status = recoveryStatus(owner, 'visual', 'fixture-ready');
    assert.equal(status.canRetry, false);
    assert.equal(status.reason, 'exhausted');
    assert.equal(status.failures, 2);
    const legacy = structuredClone(owner);
    delete legacy.pipeline.recoveryLedger;
    assert.equal(
        recoveryStatus(legacy, 'visual', 'fixture-ready').reason,
        'legacy-history',
    );
});

void test('recovery status distinguishes unknown legacy attempts from known zero', () => {
    const baseline = applyEvent(
        {},
        {
            type: 'initialize',
            evidence:
                'Recovered known stage total, mechanism outcomes unavailable',
            counters: {
                substantive: 0,
                mechanical: 0,
                product: {},
                recovery: { visual: 3 },
            },
        },
    );
    const legacy = recoveryStatus(baseline, 'visual', 'clipped-header');
    assert.equal(legacy.canRetry, false);
    assert.equal(legacy.reason, 'legacy-history');
    assert.equal(legacy.stageAttempts, 3);
    assert.equal(legacy.failures, null);
    assert.equal(legacy.extraUsed, null);
    assert.equal(legacy.authorizedAttempts, null);
    assert.equal(legacy.failureLimit, null);
    assert.equal(legacy.stageAttemptLimit, null);
    const uninitialized = recoveryStatus({}, 'visual', 'clipped-header');
    assert.equal(uninitialized.canRetry, false);
    assert.equal(uninitialized.stageAttempts, null);
    assert.equal(uninitialized.failures, null);
    const knownZero = recoveryStatus(initialize(), 'visual', 'clipped-header');
    assert.equal(knownZero.failures, 0);
    assert.equal(knownZero.stageAttempts, 0);
    assert.equal(knownZero.extraUsed, 0);
});

void test('CLI recovery status is read only and returns structured admission evidence', () => {
    const dir = mkdtempSync(join(tmpdir(), 'workflow-status-'));
    try {
        const ownerPath = join(dir, 'owner.json');
        writeFileSync(
            ownerPath,
            JSON.stringify(applyEvent(initialize(), failure('harness'))),
        );
        const before = readFileSync(ownerPath);
        const run = spawnSync(
            process.execPath,
            [
                'skills/agent-workflow/scripts/state.mjs',
                'status',
                ownerPath,
                'visual',
                'fixture-ready',
            ],
            { cwd: new URL('../../..', import.meta.url), encoding: 'utf8' },
        );
        assert.equal(run.status, 0, run.stderr);
        assert.equal(JSON.parse(run.stdout).canRetry, true);
        assert.deepEqual(readFileSync(ownerPath), before);
        const legacy = applyEvent(
            {},
            {
                type: 'initialize',
                evidence: 'Recovered stage attempts',
                counters: {
                    substantive: 0,
                    mechanical: 0,
                    product: {},
                    recovery: { visual: 3 },
                },
            },
        );
        writeFileSync(ownerPath, JSON.stringify(legacy));
        const legacyRun = spawnSync(
            process.execPath,
            [
                'skills/agent-workflow/scripts/state.mjs',
                'status',
                ownerPath,
                'visual',
                'fixture-ready',
            ],
            { cwd: new URL('../../..', import.meta.url), encoding: 'utf8' },
        );
        assert.equal(legacyRun.status, 0, legacyRun.stderr);
        assert.equal(JSON.parse(legacyRun.stdout).stageAttempts, 3);
        assert.equal(JSON.parse(legacyRun.stdout).failures, null);
        writeFileSync(ownerPath, JSON.stringify({}));
        const unknown = spawnSync(
            process.execPath,
            [
                'skills/agent-workflow/scripts/state.mjs',
                'status',
                ownerPath,
                'visual',
                'fixture-ready',
            ],
            { cwd: new URL('../../..', import.meta.url), encoding: 'utf8' },
        );
        assert.equal(unknown.status, 0, unknown.stderr);
        assert.equal(JSON.parse(unknown.stdout).stageAttempts, null);
        assert.equal(JSON.parse(unknown.stdout).failures, null);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
void test('successful unrelated recoveries do not spend a mechanism failure allowance', () => {
    let owner = initialize({ implementer_id: 'original' });
    for (const mechanism of ['selector-a', 'selector-b', 'selector-c']) {
        owner = applyEvent(owner, failure('harness', mechanism));
        owner = applyEvent(owner, recovery(mechanism));
        owner = applyEvent(owner, result(mechanism, 'success'));
    }
    assert.equal(owner.pipeline.counters.recovery.visual, 3);
    owner = applyEvent(owner, failure('harness', 'fixture-ready'));
    owner = applyEvent(owner, recovery());
    owner = applyEvent(owner, result('fixture-ready', 'failure'));
    owner = JSON.parse(JSON.stringify(owner));
    owner = applyEvent(owner, failure('product', 'overflow'));
    assert.equal(owner.pipeline.blocker, undefined);
    assert.throws(
        () => applyEvent(owner, failure('infrastructure')),
        /Reclassification/,
    );
    owner = applyEvent(owner, recovery());
    owner = applyEvent(owner, result('fixture-ready', 'failure'));
    assert.match(owner.pipeline.blocker, /recovery/);
    assert.equal(owner.implementer_id, 'original');
    assert.throws(() => applyEvent(owner, recovery()), /exhausted/);
});
void test('CI failure counts survive local success; mechanical review does not consume substantive budget', () => {
    let owner = applyEvent(initialize(), {
        ...failure('product', 'assertion'),
        stage: 'ci',
    });
    owner = applyEvent(owner, {
        type: 'success',
        classification: 'product',
        stage: 'local',
        mechanism: 'focused',
    });
    assert.equal(owner.pipeline.counters.product.ci, 1);
    owner = applyEvent(owner, {
        type: 'review',
        classification: 'substantive',
        verdict: 'clean',
    });
    owner = applyEvent(owner, {
        type: 'review',
        classification: 'mechanical',
        verdict: 'clean',
    });
    owner = applyEvent(owner, {
        type: 'review',
        classification: 'mechanical',
        verdict: 'clean',
    });
    assert.equal(owner.pipeline.counters.substantive, 1);
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'review',
                classification: 'mechanical',
                verdict: 'clean',
            }),
        /exhausted/,
    );
    owner = applyEvent(owner, {
        ...failure('product', 'assertion'),
        stage: 'ci',
    });
    assert.match(owner.pipeline.blocker, /product/);
});
void test('disposition and ownership evidence persist; stage timing excludes uncompleted periods', () => {
    let owner = applyEvent(initialize({}, '2026-10-29T09:00:00Z'), {
        type: 'disposition',
        value: 'deferred',
        evidence: 'User hold',
        at: '2026-10-29T10:00:00Z',
    });
    owner = applyEvent(owner, {
        type: 'reservations',
        paths: ['shared.json'],
        evidence: 'Retained worker still owns draft',
        at: '2026-10-29T10:00:00Z',
    });
    owner = applyEvent(owner, {
        type: 'start',
        stage: 'decision-wait',
        at: '2026-10-29T10:00:00Z',
    });
    assert.equal(owner.pipeline.durationsMs['decision-wait'], 0);
    owner = applyEvent(owner, {
        type: 'end',
        stage: 'decision-wait',
        at: '2026-10-29T10:02:00Z',
    });
    assert.equal(owner.pipeline.durationsMs['decision-wait'], 120000);
    assert.equal(owner.pipeline.disposition, 'deferred');
    assert.deepEqual(owner.pipeline.reservations, ['shared.json']);
    assert.throws(
        () => applyEvent(owner, { type: 'disposition', value: 'abandoned' }),
        /evidence/,
    );
});
void test('translation overlap permits only disjoint additions preserving all base keys', () => {
    const base = { Existing: 'Existing' };
    assert.equal(
        compatibleTranslations(base, { ...base, A: 'A' }, { ...base, B: 'B' }),
        true,
    );
    assert.equal(
        compatibleTranslations(base, { ...base, A: 'A' }, { ...base, A: 'A' }),
        false,
    );
    assert.equal(
        compatibleTranslations(
            base,
            { Existing: 'Changed' },
            { ...base, B: 'B' },
        ),
        false,
    );
    assert.equal(compatibleTranslations(base, {}, base), false);
    assert.equal(
        compatibleTranslations(base, { ...base, A: { nested: 'A' } }, base),
        false,
    );
});

void test('missing historical counters cannot be silently initialized or reset', () => {
    assert.throws(
        () => applyEvent({ implementer_id: 'retained' }, failure('product')),
        /unknown history/,
    );
    assert.throws(
        () =>
            applyEvent(initialize(), {
                type: 'initialize',
                evidence: 'Restart',
                counters: {},
            }),
        /initialized again/,
    );
});

void test('only product success breaks that stage product failure streak', () => {
    let owner = initialize();
    owner = applyEvent(owner, {
        ...failure('product', 'assertion'),
        stage: 'ci',
    });
    owner = applyEvent(owner, {
        ...failure('product', 'assertion'),
        stage: 'local',
    });
    owner = applyEvent(owner, {
        ...failure('infrastructure', 'service'),
        stage: 'local',
    });
    owner = applyEvent(owner, {
        ...recovery('service'),
        classification: 'infrastructure',
        stage: 'local',
    });
    owner = applyEvent(owner, {
        ...result('service', 'success'),
        classification: 'infrastructure',
        stage: 'local',
    });
    owner = applyEvent(owner, {
        type: 'success',
        classification: 'infrastructure',
        mechanism: 'service',
        stage: 'local',
    });
    assert.equal(owner.pipeline.counters.product.local, 1);
    assert.equal(owner.pipeline.counters.product.ci, 1);
    assert.equal(owner.pipeline.counters.recovery.local, 1);
    owner = applyEvent(owner, {
        ...failure('product', 'assertion'),
        stage: 'local',
    });
    assert.match(owner.pipeline.blocker, /product/);
});

void test('pending recovery and missing diagnosis cannot hide failed attempts', () => {
    let owner = applyEvent(initialize(), failure('harness'));
    assert.throws(
        () => applyEvent(owner, { ...recovery(), diagnosis: '' }),
        /diagnosis/,
    );
    owner = applyEvent(owner, recovery());
    assert.throws(() => applyEvent(owner, recovery('renamed')), /pending/);
    assert.throws(() => applyEvent(owner, failure('harness')), /pending/);
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'success',
                stage: 'visual',
                classification: 'harness',
                mechanism: 'fixture-ready',
            }),
        /pending/,
    );
    assert.throws(
        () => applyEvent(owner, result('renamed', 'failure')),
        /pending/,
    );
    owner = applyEvent(owner, {
        type: 'disposition',
        value: 'deferred',
        evidence: 'User pause while correction is unresolved',
    });
    owner = applyEvent(owner, { type: 'start', stage: 'decision-wait' });
    assert.equal(
        owner.pipeline.recoveryLedger.pending.mechanism,
        'fixture-ready',
    );
    owner = applyEvent(
        JSON.parse(JSON.stringify(owner)),
        result('fixture-ready', 'failure'),
    );
    assert.equal(
        owner.pipeline.recoveryLedger.failures['visual:fixture-ready'],
        1,
    );
});

void test('ordinary prerequisite preparation is separate from correction attempts', () => {
    let owner = initialize();
    owner = applyEvent(owner, {
        type: 'preparation',
        stage: 'visual',
        evidence: 'Browser readiness checked before first validation',
    });
    assert.equal(owner.pipeline.counters.recovery.visual, undefined);
    owner = applyEvent(owner, failure('harness'));
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'success',
                stage: 'visual',
                classification: 'harness',
                mechanism: 'fixture-ready',
            }),
        /recovery/,
    );
});

void test('total stage attempts stop mechanism renaming at eight', () => {
    let owner = initialize();
    for (let i = 0; i < 8; i++) {
        const mechanism = `selector-${i}`;
        owner = applyEvent(owner, failure('harness', mechanism));
        owner = applyEvent(owner, recovery(mechanism));
        owner = applyEvent(owner, result(mechanism, 'success'));
    }
    owner = applyEvent(owner, failure('harness', 'selector-8'));
    assert.throws(() => applyEvent(owner, recovery('selector-8')), /exhausted/);
});

void test('an exception cannot be spent by an unrelated mechanism', () => {
    let owner = initialize();
    for (let i = 0; i < 8; i++) {
        const mechanism = `selector-${i}`;
        owner = applyEvent(owner, failure('harness', mechanism));
        owner = applyEvent(owner, recovery(mechanism));
        owner = applyEvent(owner, result(mechanism, 'success'));
    }
    owner = applyEvent(owner, failure('harness', 'authorized'));
    owner = applyEvent(owner, {
        type: 'recovery-authorization',
        stage: 'visual',
        mechanism: 'authorized',
        additionalAttempts: 1,
        authorization: 'User approved',
        evidence: 'Focused evidence reviewed',
    });
    owner = applyEvent(owner, failure('harness', 'unrelated'));
    assert.throws(() => applyEvent(owner, recovery('unrelated')), /exhausted/);
    owner = applyEvent(owner, recovery('authorized'));
    owner = applyEvent(owner, result('authorized', 'success'));
    owner = applyEvent(owner, failure('harness', 'authorized'));
    assert.throws(() => applyEvent(owner, recovery('authorized')), /exhausted/);
});

void test('authorization for another mechanism cannot clear an exhausted blocker', () => {
    let owner = applyEvent(initialize(), failure('harness', 'blocked'));
    owner = applyEvent(owner, failure('harness', 'other'));
    for (let i = 0; i < 2; i++) {
        owner = applyEvent(owner, recovery('blocked'));
        owner = applyEvent(owner, result('blocked', 'failure'));
    }
    assert.match(owner.pipeline.blocker, /recovery/);
    owner = applyEvent(owner, {
        type: 'recovery-authorization',
        stage: 'visual',
        mechanism: 'other',
        additionalAttempts: 1,
        authorization: 'User approved other',
        evidence: 'Other diagnosis',
    });
    assert.match(owner.pipeline.blocker, /recovery/);
    assert.throws(() => applyEvent(owner, recovery('other')), /exhausted/);
});

void test('recovery authorization cannot clear a later product or review blocker', () => {
    for (const laterBlocker of ['product', 'review']) {
        let owner = applyEvent(initialize(), failure('harness', 'blocked'));
        for (let i = 0; i < 2; i++) {
            owner = applyEvent(owner, recovery('blocked'));
            owner = applyEvent(owner, result('blocked', 'failure'));
        }
        if (laterBlocker === 'product') {
            owner = applyEvent(owner, failure('product', 'assertion'));
            owner = applyEvent(owner, failure('product', 'assertion'));
        } else {
            for (let i = 0; i < 3; i++) {
                owner = applyEvent(owner, {
                    type: 'review',
                    classification: 'substantive',
                    verdict: 'findings',
                });
            }
        }
        const blocker = owner.pipeline.blocker;
        owner = applyEvent(owner, {
            type: 'recovery-authorization',
            stage: 'visual',
            mechanism: 'blocked',
            additionalAttempts: 1,
            authorization: 'One scoped retry approved',
            evidence: 'Recovery failures reviewed',
        });
        assert.equal(owner.pipeline.blocker, blocker, laterBlocker);
        assert.throws(
            () => applyEvent(owner, recovery('blocked')),
            /exhausted/,
            laterBlocker,
        );
    }
});

void test('scoped authorization adds bounded recovery capacity without changing review or product limits', () => {
    let owner = applyEvent(initialize(), failure('harness'));
    for (let i = 0; i < 2; i++) {
        owner = applyEvent(owner, recovery());
        owner = applyEvent(owner, result('fixture-ready', 'failure'));
    }
    assert.throws(() => applyEvent(owner, recovery()), /exhausted/);
    owner = applyEvent(owner, {
        type: 'recovery-authorization',
        stage: 'visual',
        mechanism: 'fixture-ready',
        additionalAttempts: 1,
        authorization: 'User approved one focused retry',
        evidence: 'Two failures reviewed; same selector diagnosis',
    });
    const admission = recoveryStatus(owner, 'visual', 'fixture-ready');
    assert.equal(admission.canRetry, true);
    assert.equal(admission.failureLimit, 3);
    assert.equal(admission.authorizedAttempts, 1);
    owner = applyEvent(owner, recovery());
    owner = applyEvent(owner, result('fixture-ready', 'success'));
    assert.equal(owner.pipeline.limits.product, 2);
    assert.equal(owner.pipeline.limits.substantive, 3);
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'recovery-authorization',
                stage: 'visual',
                mechanism: 'fixture-ready',
                additionalAttempts: 1,
                authorization: 'Again',
                evidence: 'Again',
            }),
        /already authorized/,
    );
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'recovery-authorization',
                stage: 'visual',
                mechanism: 'another',
                additionalAttempts: 2,
                authorization: 'User approved',
                evidence: 'Reviewed',
            }),
        /known|exhausted/,
    );
});

void test('legacy recovery state fails closed while product events remain usable', () => {
    let owner = initialize();
    delete owner.pipeline.recoveryLedger;
    owner = applyEvent(owner, failure('harness'));
    assert.throws(() => applyEvent(owner, recovery()), /legacy|unknown/i);
    owner = applyEvent(owner, failure('product', 'assertion'));
    assert.equal(owner.pipeline.counters.product.visual, 1);
});

void test('CLI rejects invalid recovery without changing owner bytes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'workflow-recovery-'));
    try {
        const ownerPath = join(dir, 'owner.json');
        const eventPath = join(dir, 'event.json');
        writeFileSync(ownerPath, JSON.stringify(initialize()));
        writeFileSync(eventPath, JSON.stringify(recovery()));
        const before = readFileSync(ownerPath);
        const run = spawnSync(
            process.execPath,
            ['skills/agent-workflow/scripts/state.mjs', ownerPath, eventPath],
            {
                cwd: new URL('../../..', import.meta.url),
                encoding: 'utf8',
            },
        );
        assert.equal(run.status, 1);
        assert.match(run.stderr, /prior diagnosed failure/);
        assert.deepEqual(readFileSync(ownerPath), before);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

void test('CLI persists the paired attempt and result across invocations', () => {
    const dir = mkdtempSync(join(tmpdir(), 'workflow-recovery-'));
    try {
        const ownerPath = join(dir, 'owner.json');
        const eventPath = join(dir, 'event.json');
        writeFileSync(
            ownerPath,
            JSON.stringify(applyEvent(initialize(), failure('harness'))),
        );
        const runEvent = (event) => {
            writeFileSync(eventPath, JSON.stringify(event));
            const run = spawnSync(
                process.execPath,
                [
                    'skills/agent-workflow/scripts/state.mjs',
                    ownerPath,
                    eventPath,
                ],
                {
                    cwd: new URL('../../..', import.meta.url),
                    encoding: 'utf8',
                },
            );
            assert.equal(run.status, 0, run.stderr);
            return JSON.parse(readFileSync(ownerPath));
        };
        let owner = runEvent(recovery());
        assert.equal(
            owner.pipeline.recoveryLedger.pending.mechanism,
            'fixture-ready',
        );
        owner = runEvent(result('fixture-ready', 'failure'));
        assert.equal(owner.pipeline.recoveryLedger.pending, null);
        assert.equal(
            owner.pipeline.recoveryLedger.failures['visual:fixture-ready'],
            1,
        );
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
void test('tier events keep a history and never lower the tier', () => {
    let owner = initialize({}, '2026-11-18T10:00:00Z');
    owner = applyEvent(owner, {
        type: 'tier',
        tier: 'M',
        reason: 'Stated medium, 9 done-when rows',
        at: '2026-11-18T10:01:00Z',
    });
    owner = applyEvent(owner, {
        type: 'tier',
        tier: 'L',
        reason: 'First checkpoint showed a second contract consumer',
        at: '2026-11-18T11:00:00Z',
    });
    assert.equal(owner.pipeline.tier, 'L');
    assert.deepEqual(
        owner.pipeline.tierHistory.map((entry) => entry.tier),
        ['M', 'L'],
    );
    assert.throws(
        () => applyEvent(owner, { type: 'tier', tier: 'S', reason: 'Smaller' }),
        /never drops/,
    );
    assert.throws(
        () => applyEvent(owner, { type: 'tier', tier: 'XL', reason: 'Huge' }),
        /S, M or L/,
    );
});
void test('worktree-path and replacement update identity with history and survive a pending correction', () => {
    let owner = applyEvent(
        { worktree: '/w/dra-1', implementer_id: 'agent-a' },
        {
            type: 'initialize',
            evidence: 'New admission',
            counters: {
                substantive: 0,
                mechanical: 0,
                product: {},
                recovery: {},
            },
        },
    );
    owner = applyEvent(owner, failure('harness'));
    owner = applyEvent(owner, recovery());
    owner = applyEvent(owner, {
        type: 'worktree-path',
        previous_worktree: '/w/dra-1',
        worktree: '/w2/dra-1',
        reason: 'Worktree root moved',
        evidence: 'git worktree list shows /w2/dra-1 on the task branch',
    });
    assert.equal(owner.worktree, '/w2/dra-1');
    assert.deepEqual(
        owner.worktree_history.map((entry) => entry.from),
        ['/w/dra-1'],
    );
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'worktree-path',
                previous_worktree: '/w/other',
                worktree: '/w3',
                reason: 'x',
                evidence: 'y',
            }),
        /does not match the record/,
    );
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'replacement',
                implementer_id: 'agent-b',
                reason: 'Host lost',
                handoff_path: '/w2/h.md',
                previous_cannot_write: true,
                evidence: 'x',
            }),
        /pending recovery/,
    );
    owner = applyEvent(owner, result('fixture-ready', 'success'));
    assert.throws(
        () =>
            applyEvent(owner, {
                type: 'replacement',
                implementer_id: 'agent-b',
                reason: 'Host lost',
                handoff_path: '/w2/h.md',
                evidence: 'x',
            }),
        /previous_cannot_write/,
    );
    owner = applyEvent(owner, {
        type: 'replacement',
        implementer_id: 'agent-b',
        reason: 'Host lost the worker after a restart',
        handoff_path: '/w2/dra-1/.agent-workflow/handoff-t01.md',
        previous_cannot_write: true,
        evidence: 'Resume returned unknown agent; old session closed',
    });
    assert.equal(owner.implementer_id, 'agent-b');
    assert.deepEqual(
        owner.replacement_history.map((entry) => [entry.old_id, entry.new_id]),
        [['agent-a', 'agent-b']],
    );
    assert.equal(
        owner.pipeline.recoveryLedger.failures['visual:fixture-ready'],
        undefined,
    );
});

void test('CLI refuses to write while another writer holds the record lock', () => {
    const dir = mkdtempSync(join(tmpdir(), 'workflow-lock-'));
    try {
        const ownerPath = join(dir, 'owner.json');
        const eventPath = join(dir, 'event.json');
        writeFileSync(ownerPath, JSON.stringify(initialize()));
        writeFileSync(
            eventPath,
            JSON.stringify({
                type: 'disposition',
                value: 'deferred',
                evidence: 'User asked to pause',
            }),
        );
        writeFileSync(ownerPath + '.lock', 'other writer');
        const before = readFileSync(ownerPath, 'utf8');
        const run = spawnSync(
            process.execPath,
            ['skills/agent-workflow/scripts/state.mjs', ownerPath, eventPath],
            {
                cwd: new URL('../../..', import.meta.url),
                encoding: 'utf8',
            },
        );
        assert.equal(run.status, 1);
        assert.match(run.stderr, /being written/);
        assert.equal(readFileSync(ownerPath, 'utf8'), before);
        assert.equal(readFileSync(ownerPath + '.lock', 'utf8'), 'other writer');
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

void test('one test-only review can close an exhausted substantive budget, once', () => {
    const review = (classification, verdict) => ({
        type: 'review',
        classification,
        verdict,
        evidence: 'review3-findings.md: only missing tests remain',
    });
    const testOnly = (verdict) => review('test-only', verdict);
    let owner = initialize();
    for (let i = 0; i < 2; i++)
        owner = applyEvent(owner, review('substantive', 'findings'));
    assert.throws(() => applyEvent(owner, testOnly('clean')), /exhausted/);
    owner = applyEvent(owner, review('substantive', 'findings'));
    assert.match(owner.pipeline.blocker, /Review budget/);

    const closed = applyEvent(owner, testOnly('clean'));
    assert.equal(closed.pipeline.blocker, undefined);
    assert.equal(closed.pipeline.counters.substantive, 3);

    const open = applyEvent(owner, testOnly('findings'));
    assert.match(open.pipeline.blocker, /Review budget/);
    assert.throws(() => applyEvent(open, testOnly('clean')), /already used/);
});
