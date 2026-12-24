#!/usr/bin/env node
// PreToolUse guard: the main checkout is read-only (AGENTS.md#worktrees). Blocks file edits inside it and git
// writes that act on it while it sits on a protected branch. What counts is the checkout the command acts on (`cd`, `git -C`),
// not the session's folder. Exit 2 sends the message back to the agent.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GUARDED = ['commit', 'push', 'merge', 'rebase', 'reset'];
const PROTECTED = ['dev', 'main'];
const SHELLS = ['bash', 'sh', 'zsh'];
const GIT_OPTIONS_WITH_VALUE = ['-c', '--namespace', '--config-env'];
const UNKNOWN = Symbol('unknown folder');

// A heredoc body is text, not commands, unless a shell reads it or it can expand a command substitution.
export function dropHeredocs(command) {
    return command.replace(
        /^(.*?)<<-?[ \t]*(['"]?)(\w+)\2(.*)\n([\s\S]*?)^[ \t]*\3[ \t]*$/gm,
        (all, before, quote, _word, rest, body) => {
            const shellReads = new RegExp(
                `(^|[\\s/;&|(])(${SHELLS.join('|')})\\b`,
            ).test(before + rest);
            const expands = !quote && /\$\(|`/.test(body);
            return shellReads || expands ? all : before + rest;
        },
    );
}

// Splits a command into words ({ text, dynamic }) and operators ({ op }). `dynamic` words hold $ or ` expansions.
export function tokenize(command) {
    const tokens = [];
    let word = null;
    const add = (text) => {
        word ??= { text: '', dynamic: false };
        word.text += text;
    };
    const flush = () => {
        if (word) tokens.push(word);
        word = null;
    };
    for (let i = 0; i < command.length; i++) {
        const c = command[i];
        if (c === '\\') {
            i++;
            if (command[i] !== '\n') add(command[i] ?? '');
        } else if (c === "'") {
            const end = command.indexOf("'", i + 1);
            const stop = end < 0 ? command.length : end;
            add(command.slice(i + 1, stop));
            i = stop;
        } else if (c === '"') {
            add('');
            for (i++; i < command.length && command[i] !== '"'; i++) {
                if (command[i] === '\\') i++;
                else if (command[i] === '$' || command[i] === '`')
                    word.dynamic = true;
                add(command[i] ?? '');
            }
        } else if (/[;&|\n(){}`]/.test(c)) {
            flush();
            tokens.push({ op: c });
        } else if (/\s/.test(c)) {
            flush();
        } else {
            add(c);
            if (c === '$') word.dynamic = true;
        }
    }
    flush();
    return tokens;
}

function move(from, word) {
    if (word.dynamic) return UNKNOWN;
    const path = word.text.replace(/^~(?=\/|$)/, homedir());
    if (path.startsWith('/')) return path;
    return from === UNKNOWN ? UNKNOWN : resolve(from, path);
}

function pushesToProtected(ref) {
    const target = ref
        .replace(/^\+/, '')
        .split(':')
        .at(-1)
        .replace(/^refs\/heads\//, '');
    return PROTECTED.includes(target);
}

// Reads the git call in one simple command, or null: { verb, dir, toProtected }.
function gitCall(words, dir) {
    const at = words.findIndex((w) => basename(w.text) === 'git');
    if (at < 0) return null;
    let target = dir;
    let i = at + 1;
    for (; words[i]?.text.startsWith('-'); i++) {
        if (words[i].text === '-C' && words[i + 1])
            target = move(target, words[++i]);
        else if (/^--(git-dir|work-tree)/.test(words[i].text)) target = UNKNOWN;
        else if (GIT_OPTIONS_WITH_VALUE.includes(words[i].text)) i++;
    }
    const verb = words[i]?.text;
    // A fast-forward creates no commit: it is how the main checkout follows origin/dev.
    if (
        verb === 'merge' &&
        words.slice(i + 1).some((w) => w.text === '--ff-only')
    )
        return null;
    const toProtected =
        verb === 'push' &&
        words.slice(i + 1).some((w) => pushesToProtected(w.text));
    return { verb, dir: target, toProtected };
}

// The script of a `bash -c '…'` command, or null.
function nestedScript(words) {
    const shell = words.findIndex((w) => SHELLS.includes(basename(w.text)));
    if (shell < 0) return null;
    const flag = words.findIndex((w, i) => i > shell && /^-\w*c$/.test(w.text));
    return flag < 0 ? null : (words[flag + 1]?.text ?? null);
}

// Every guarded git call in the command. Its dir is UNKNOWN when it depends on an expansion.
export function gitWrites(command, cwd) {
    const found = [];
    const outer = [];
    let dir = cwd;
    let words = [];
    const endCommand = () => {
        const script = nestedScript(words);
        if (script) found.push(...gitWrites(script, dir));
        const call = gitCall(words, dir);
        if (call && GUARDED.includes(call.verb)) found.push(call);
        const [name, target] = words;
        if (name?.text === 'cd') dir = target ? move(dir, target) : homedir();
        if (name?.text === 'pushd' || name?.text === 'popd') dir = UNKNOWN;
        words = [];
    };
    for (const token of tokenize(dropHeredocs(command))) {
        if (!token.op) {
            words.push(token);
            continue;
        }
        endCommand();
        if (token.op === '(') outer.push(dir);
        if (token.op === ')' && outer.length) dir = outer.pop();
    }
    endCommand();
    return found;
}

function git(dir, ...args) {
    try {
        return execFileSync('git', ['-C', dir, ...args], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
    } catch {
        return null;
    }
}
const commonDir = (dir) =>
    git(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir');

function editProblem(input, cwd, common) {
    const path = input.file_path ?? input.notebook_path;
    if (!path || !resolve(cwd, path).startsWith(dirname(common) + sep))
        return null;
    return 'The main checkout is read-only. Create a worktree: git fetch origin && git worktree add ../guixa-worktrees/<slug> -b <type>/<id-description> origin/dev, then edit there.';
}

function writeProblem({ verb, dir, toProtected }, command, common) {
    if (toProtected)
        return 'Never push to dev or main. Push the task branch and open a PR.';
    if (dir === UNKNOWN)
        return `Can't tell which checkout this git ${verb} acts on. Write the worktree as a literal path: git -C <worktree> ${verb} …`;
    if (!existsSync(dir))
        // unless this same command creates it
        return /\bworktree\s+add\b/.test(command)
            ? null
            : `git ${verb} acts on ${dir}, which doesn't exist.`;
    if (commonDir(dir) !== common) return null;
    const branch = git(dir, 'branch', '--show-current');
    if (!PROTECTED.includes(branch)) return null;
    return `git ${verb} would act on ${branch} (${dir}). Work on a task branch: git -C <worktree> ${verb} …`;
}

// Returns the reason to block, or null.
export function guard(
    { tool_name: tool, tool_input: input = {}, cwd },
    projectDir = cwd,
) {
    const common = cwd && commonDir(projectDir);
    if (!common) return null;
    if (['Edit', 'Write', 'NotebookEdit'].includes(tool))
        return editProblem(input, cwd, common);
    if (tool !== 'Bash') return null;
    const command = input.command ?? '';
    for (const write of gitWrites(command, cwd)) {
        const problem = writeProblem(write, command, common);
        if (problem) return problem;
    }
    return null;
}

if (
    process.argv[1] &&
    resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    const reason = guard(
        JSON.parse(readFileSync(0, 'utf8')),
        process.env.CLAUDE_PROJECT_DIR || undefined,
    );
    if (reason) {
        console.error(reason);
        process.exit(2);
    }
}
