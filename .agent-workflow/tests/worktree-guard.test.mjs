import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { guard } from '../../.claude/hooks/worktree-guard.mjs';

// Git hooks export GIT_DIR and friends, which would point these calls at the real repository.
for (const name of Object.keys(process.env))
    if (name.startsWith('GIT_')) delete process.env[name];
const base = realpathSync(mkdtempSync(join(tmpdir(), 'guard-')));
after(() => rmSync(base, { recursive: true, force: true }));
const main = join(base, 'app');
const tree = join(base, 'trees', 'task');
const other = join(base, 'other');
const git = (...args) =>
    execFileSync(
        'git',
        [
            '-c',
            'user.name=t',
            '-c',
            'user.email=t@t',
            '-c',
            'core.hooksPath=/dev/null',
            ...args,
        ],
        { stdio: 'ignore' },
    );
for (const repo of [main, other]) {
    git('init', '-q', '-b', 'dev', repo);
    git('-C', repo, 'commit', '-q', '--allow-empty', '-m', 'x');
}
git('-C', main, 'worktree', 'add', '-q', tree, '-b', 'chore/task');

const bash = (command, cwd = main) =>
    guard({ tool_name: 'Bash', tool_input: { command }, cwd }, main);

void test('git writes that act on a task worktree pass, wherever the session sits', () => {
    for (const command of [
        `git -C ${tree} commit -m "x"`,
        `cd ${tree} && git add -A && git commit -m 'merge; push'`,
        'git -C ../trees/task push -u origin chore/task',
        `git -C "${tree}" -c core.editor=true rebase origin/dev`,
        `(cd ${tree} && git push)`,
        `git worktree add ${base}/new -b chore/new && git -C ${base}/new commit -m x`,
        `git -C ${other} commit -m "another repository"`,
    ])
        assert.equal(bash(command), null, command);
    assert.equal(bash('git commit -m x', tree), null);
});

void test('git writes that act on the main checkout are blocked, wherever the session sits', () => {
    for (const command of [
        'git commit -m x',
        'git add -A && git commit -m x',
        `git -C ${main} commit -m x`,
        `(cd ${tree} && git status); git commit -m x`,
        `cd ${tree}; cd ${main}; git reset --hard`,
        'GIT_EDITOR=true git merge origin/dev',
        'bash -c "git rebase origin/dev"',
        'echo $(git commit -m x)',
        'bash <<E\ngit commit -m x\nE',
    ])
        assert.match(bash(command) ?? '', /would act on dev/, command);
    assert.match(bash(`cd ${main} && git push`, tree), /would act on dev/);
});

void test('an unknown or missing target is blocked instead of guessed', () => {
    for (const command of [
        'git -C "$W" commit -m x',
        'cd $W && git commit -m x',
        `cd ${tree}; popd; git commit -m x`,
        `git --git-dir=${main}/.git commit -m x`,
    ])
        assert.match(bash(command) ?? '', /literal path/, command);
    assert.match(bash(`cd ${base}/gone; git commit -m x`), /doesn't exist/);
});

void test('a task worktree cannot push to dev or main', () => {
    for (const ref of [
        'HEAD:dev',
        'dev',
        'HEAD:main',
        'chore/task:refs/heads/main',
        '+main',
    ])
        assert.match(
            bash(`git -C ${tree} push origin ${ref}`) ?? '',
            /Never push to dev or main/,
            ref,
        );
});

void test('commands that only mention a git write, and fast-forwards, pass on dev', () => {
    for (const command of [
        'git merge-base HEAD origin/dev',
        'gh pr view 1 --json mergeCommit',
        'git merge --ff-only origin/dev',
        'git log --grep "git commit"',
        'gh pr create --body "run git push"',
        "cat > notes.md <<'E'\ngit commit -m x\nE\nls",
    ])
        assert.equal(bash(command), null, command);
    assert.match(
        bash("cat > notes.md <<'E'\ntext\nE\ngit commit -m x"),
        /would act on dev/,
    );
});

void test('file edits are blocked only inside the main checkout', () => {
    const edit = (file_path, cwd = main) =>
        guard({ tool_name: 'Edit', tool_input: { file_path }, cwd }, main);
    assert.match(edit(join(main, 'a.js')), /read-only/);
    assert.match(edit(join(main, 'a.js'), tree), /read-only/);
    assert.equal(edit(join(tree, 'a.js')), null);
});
