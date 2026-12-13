// Browser-side probes. Each function is self-contained so it can be serialized through CDP.

// Rules of the served stylesheets that read a changed custom property, followed transitively.
export function findConsumers(variables) {
    const pending = [...variables];
    const seen = new Set(pending);
    const consumers = [];
    const rules = [];
    const collect = (list, parent) => {
        for (const rule of list) {
            let selector = parent;
            if (rule.selectorText !== undefined)
                selector = !parent
                    ? rule.selectorText
                    : rule.selectorText.includes('&')
                      ? rule.selectorText.replaceAll('&', `:is(${parent})`)
                      : `:is(${parent}) ${rule.selectorText}`;
            if (rule.style && selector)
                rules.push({ selector, style: rule.style });
            if (rule.cssRules) collect(rule.cssRules, selector);
        }
    };
    for (const sheet of document.styleSheets) collect(sheet.cssRules, '');
    while (pending.length) {
        const variable = pending.pop();
        const reads = new RegExp(`var\\(\\s*${variable}(?![\\w-])`);
        for (const { selector, style } of rules) {
            const properties = [];
            for (const property of style) {
                // A shorthand holding var() leaves its longhands empty, so match the whole block.
                const value = style.getPropertyValue(property);
                if (value ? !reads.test(value) : !reads.test(style.cssText))
                    continue;
                if (!property.startsWith('--')) properties.push(property);
                else if (!seen.has(property)) {
                    seen.add(property);
                    pending.push(property);
                }
            }
            if (properties.length)
                consumers.push({ selector, properties, all: false });
        }
    }
    return consumers;
}

// Computed values and document boxes of everything under the layout parent of each changed rule.
export function readStyles(rules) {
    const statePseudo =
        /:(hover|focus-visible|focus-within|focus|active)(?![\w-])/g;
    const pseudoElement = /::?(before|after|placeholder|marker|backdrop)\b/;
    const expanded = new Set();
    const shorthand = document.createElement('div').style;
    let all = false;
    for (const rule of rules) {
        all ||= rule.all;
        for (const property of rule.properties) {
            shorthand.cssText = '';
            // "initial" is valid everywhere, so the browser lists the longhands for us.
            shorthand.setProperty(property, 'initial');
            const longhands = [...shorthand];
            for (const name of longhands.length ? longhands : [property])
                expanded.add(name);
        }
    }
    const scope = new Set();
    const pseudos = [];
    const unmatched = [];
    const layoutParent = (element) => {
        for (
            let node = element.parentElement;
            node;
            node = node.parentElement
        ) {
            const style = getComputedStyle(node);
            if (
                /flex|grid/.test(style.display) ||
                style.containerType !== 'normal'
            )
                return node;
        }
        return document.body;
    };
    for (const rule of rules) {
        const pseudo = rule.selector.match(pseudoElement)?.[1];
        const selector = rule.selector
            .replace(new RegExp(pseudoElement, 'g'), '')
            .replace(statePseudo, '')
            .replace(/(^|[\s>+~,(])(?=$|[\s>+~,)])/g, '$1*');
        let matched;
        try {
            matched = [...document.querySelectorAll(selector)];
        } catch {
            matched = [];
        }
        if (!matched.length) unmatched.push(rule.selector);
        for (const element of matched) {
            if (pseudo) pseudos.push([element, `::${pseudo}`]);
            const root =
                element === document.documentElement ||
                element === document.body
                    ? document.body
                    : layoutParent(element);
            scope.add(element);
            scope.add(root);
            for (const child of root.querySelectorAll('*')) scope.add(child);
        }
    }
    const path = (element) => {
        const segments = [];
        for (let node = element; node; node = node.parentElement) {
            const test = node.getAttribute('data-test');
            const tag = node.tagName.toLowerCase();
            if (test) {
                segments.unshift(`${tag}[data-test="${test}"]`);
                break;
            }
            const twins = [...(node.parentElement?.children ?? [])].filter(
                (child) => child.tagName === node.tagName,
            );
            segments.unshift(
                twins.length > 1
                    ? `${tag}:nth-of-type(${twins.indexOf(node) + 1})`
                    : tag,
            );
            if (node === document.body) break;
        }
        return segments.join(' > ');
    };
    const values = (style) =>
        Object.fromEntries(
            (all
                ? [...style].filter((name) => !name.startsWith('--'))
                : [...expanded]
            ).map((name) => [name, style.getPropertyValue(name)]),
        );
    const round = (number) => Math.round(number * 100) / 100;
    const elements = {};
    for (const element of scope) {
        if (/^(SCRIPT|STYLE|LINK|META|HEAD|TITLE)$/.test(element.tagName))
            continue;
        const box = element.getBoundingClientRect();
        elements[path(element)] = {
            box: [box.x + scrollX, box.y + scrollY, box.width, box.height]
                .map(round)
                .join(','),
            ...values(getComputedStyle(element)),
        };
    }
    for (const [element, pseudo] of pseudos)
        elements[path(element) + pseudo] = values(
            getComputedStyle(element, pseudo),
        );
    return { elements, unmatched };
}

// Content widths of the query containers a threshold could apply to, and whether each passes it.
export function containerState({ name, operator, value, unit }) {
    const rootSize = parseFloat(
        getComputedStyle(document.documentElement).fontSize,
    );
    const limit = unit === 'px' ? value : value * rootSize;
    const compare = {
        '>=': (width) => width >= limit,
        '<=': (width) => width <= limit,
        '>': (width) => width > limit,
        '<': (width) => width < limit,
    }[operator];
    return [...document.querySelectorAll('*')]
        .filter((element) => {
            const style = getComputedStyle(element);
            return (
                style.containerType !== 'normal' &&
                element.getClientRects().length > 0 &&
                (!name || style.containerName.split(' ').includes(name))
            );
        })
        .map((element) => {
            const style = getComputedStyle(element);
            const width = [
                'borderLeftWidth',
                'borderRightWidth',
                'paddingLeft',
                'paddingRight',
            ].reduce(
                (rest, side) => rest - parseFloat(style[side]),
                element.getBoundingClientRect().width,
            );
            return compare(width);
        });
}
