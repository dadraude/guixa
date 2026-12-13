// Reads source stylesheets to learn what a task changed: declarations, selectors and width thresholds.

const groupingAtRules = /^@(media|container|supports|layer|starting-style)\b/;

function parseBlocks(css) {
    const root = { prelude: '', declarations: [], children: [] };
    const stack = [root];
    let text = '';
    let depth = 0;
    let quote = '';
    const addDeclaration = () => {
        const node = stack.at(-1);
        const statement = text.trim();
        text = '';
        if (statement.startsWith('@apply ')) {
            node.declarations.push(['@apply', statement.slice(7)]);
            return;
        }
        const colon = statement.indexOf(':');
        if (statement.startsWith('@') || colon < 1) return;
        node.declarations.push([
            statement.slice(0, colon).trim(),
            statement
                .slice(colon + 1)
                .trim()
                .replace(/\s+/g, ' '),
        ]);
    };
    for (let index = 0; index < css.length; index++) {
        const char = css[index];
        if (quote) {
            text += char;
            if (char === '\\') text += css[++index];
            else if (char === quote) quote = '';
            continue;
        }
        if (char === '/' && css[index + 1] === '*') {
            const close = css.indexOf('*/', index + 2);
            index = close === -1 ? css.length : close + 1;
            continue;
        }
        if (char === '"' || char === "'") quote = char;
        if (char === '(') depth++;
        if (char === ')') depth--;
        if (char === '{' && !depth) {
            const child = {
                prelude: text.trim().replace(/\s+/g, ' '),
                declarations: [],
                children: [],
            };
            stack.at(-1).children.push(child);
            stack.push(child);
            text = '';
            continue;
        }
        if ((char === ';' || char === '}') && !depth) {
            addDeclaration();
            if (char === '}' && stack.length > 1) stack.pop();
            continue;
        }
        text += char;
    }
    return root;
}

export function splitSelectors(selector) {
    const parts = [''];
    let depth = 0;
    for (const char of selector) {
        if (char === '(' || char === '[') depth++;
        if (char === ')' || char === ']') depth--;
        if (char === ',' && !depth) parts.push('');
        else parts[parts.length - 1] += char;
    }
    return parts.map((part) => part.trim()).filter(Boolean);
}

function nest(parent, selector) {
    if (!parent) return selector;
    const wrapped =
        splitSelectors(parent).length > 1 ? `:is(${parent})` : parent;
    return splitSelectors(selector)
        .map((part) =>
            part.includes('&')
                ? part.replaceAll('&', wrapped)
                : `${wrapped} ${part}`,
        )
        .join(', ');
}

// One entry per (at-rule context, selector) with its declarations in source order.
export function styleRules(css) {
    const rules = new Map();
    const unsupported = new Set();
    const add = (context, selector, declarations) => {
        if (!declarations.length) return;
        const key = JSON.stringify([context, selector]);
        const rule = rules.get(key) ?? {
            context,
            selector,
            declarations: new Map(),
        };
        for (const [property, value] of declarations) {
            const previous = rule.declarations.get(property);
            rule.declarations.set(
                property,
                previous === undefined ? value : `${previous}; ${value}`,
            );
        }
        rules.set(key, rule);
    };
    const visit = (node, context, selector) => {
        const { prelude } = node;
        if (prelude.startsWith('@theme')) {
            add(context, ':root', node.declarations);
            return;
        }
        if (groupingAtRules.test(prelude)) {
            const inner = [...context, prelude];
            if (selector) add(inner, selector, node.declarations);
            for (const child of node.children) visit(child, inner, selector);
            return;
        }
        if (prelude.startsWith('@')) {
            unsupported.add(prelude);
            add(context, prelude, [['@block', JSON.stringify(node)]]);
            return;
        }
        const resolved = nest(selector, prelude);
        add(context, resolved, node.declarations);
        for (const child of node.children) visit(child, context, resolved);
    };
    for (const child of parseBlocks(css).children) visit(child, [], '');
    return { rules, unsupported };
}

const lengthPattern = /^(\d*\.?\d+)(px|rem|em)$/;

// A width condition as the first integer widths on each side of where it flips.
export function parseThresholds(prelude) {
    const match = prelude.match(/^@(media|container)\s+([\w-]+(?=\s+\())?/);
    if (!match) return { thresholds: [], unsupported: [] };
    const [, type, rawName] = match;
    const name = rawName && rawName !== 'not' ? rawName : '';
    const thresholds = [];
    const unsupported = [];
    for (const [, condition] of prelude.matchAll(/\(([^()]*)\)/g)) {
        if (!/width|height|inline-size|block-size/.test(condition)) continue;
        const legacy = condition.match(
            /^\s*(min|max)-(?:width|inline-size)\s*:\s*(\S+)\s*$/,
        );
        const range = condition.match(
            /^\s*(?:width|inline-size)\s*(>=|<=|>|<)\s*(\S+)\s*$/,
        );
        const operator = legacy
            ? legacy[1] === 'min'
                ? '>='
                : '<='
            : range?.[1];
        const length = (legacy?.[2] ?? range?.[2])?.match(lengthPattern);
        if (!operator || !length) {
            unsupported.push(`${prelude}`);
            continue;
        }
        thresholds.push({
            type,
            name,
            operator,
            value: Number(length[1]),
            unit: length[2],
        });
    }
    return { thresholds, unsupported };
}

export function viewportPair({ operator, value, unit }) {
    // Media queries resolve rem against the browser default, not the document's root size.
    const pixels = unit === 'px' ? value : value * 16;
    if (operator === '>=' || operator === '<')
        return [Math.ceil(pixels) - 1, Math.ceil(pixels)];
    return [Math.floor(pixels), Math.floor(pixels) + 1];
}

export function changedCss(before, after) {
    const old = styleRules(before);
    const current = styleRules(after);
    const rules = [];
    const variables = new Set();
    const thresholds = new Map();
    const unmeasured = new Set();
    for (const key of new Set([...old.rules.keys(), ...current.rules.keys()])) {
        const rule = current.rules.get(key) ?? old.rules.get(key);
        const left = old.rules.get(key)?.declarations ?? new Map();
        const right = current.rules.get(key)?.declarations ?? new Map();
        const changed = [...new Set([...left.keys(), ...right.keys()])].filter(
            (property) => left.get(property) !== right.get(property),
        );
        if (!changed.length) continue;
        for (const prelude of rule.context) {
            const parsed = parseThresholds(prelude);
            for (const threshold of parsed.thresholds)
                thresholds.set(JSON.stringify(threshold), threshold);
            for (const condition of parsed.unsupported)
                unmeasured.add(`condition ${condition}`);
        }
        if (rule.selector.startsWith('@')) {
            unmeasured.add(`changed ${rule.selector}`);
            continue;
        }
        for (const property of changed)
            if (property.startsWith('--')) variables.add(property);
        const properties = changed.filter(
            (property) => !property.startsWith('--') && property !== '@apply',
        );
        const all = changed.includes('@apply');
        if (properties.length || all)
            rules.push({ selector: rule.selector, properties, all });
    }
    return {
        rules,
        variables: [...variables],
        thresholds: [...thresholds.values()],
        unmeasured: [...unmeasured],
    };
}

export function mergeChanges(changes) {
    const unique = (items) => [
        ...new Map(items.map((item) => [JSON.stringify(item), item])).values(),
    ];
    return {
        rules: unique(changes.flatMap((change) => change.rules)),
        variables: unique(changes.flatMap((change) => change.variables)),
        thresholds: unique(changes.flatMap((change) => change.thresholds)),
        unmeasured: unique(changes.flatMap((change) => change.unmeasured)),
    };
}
