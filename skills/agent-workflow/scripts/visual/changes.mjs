// Turns two measurements into the lines a Change entry must carry, and checks the entry.

const states = /:(hover|focus-visible|focus-within|focus|active)$/;

function caseDifferences(before, after) {
    const differences = [];
    for (const element of new Set([
        ...Object.keys(before),
        ...Object.keys(after),
    ])) {
        const left = before[element];
        const right = after[element];
        if (!left || !right) {
            differences.push([
                element,
                'element',
                left ? 'present' : 'absent',
                right ? 'present' : 'absent',
            ]);
            continue;
        }
        for (const property of Object.keys(right))
            if (property in left && left[property] !== right[property])
                differences.push([
                    element,
                    property,
                    left[property],
                    right[property],
                ]);
    }
    // A forced state repeats every resting difference; keep only what the state itself adds.
    const resting = new Set(
        differences
            .filter(([element]) => !states.test(element))
            .map((difference) => JSON.stringify(difference)),
    );
    return differences.filter(([element, ...rest]) => {
        if (!states.test(element)) return true;
        return !resting.has(
            JSON.stringify([element.replace(states, ''), ...rest]),
        );
    });
}

const cell = (value) =>
    String(value).replaceAll('|', '\\|').replace(/\s+/g, ' ').trim() ||
    '(empty)';

// `before` and `after` map a case id to its measured elements.
export function changeLines(since, before, after) {
    const grouped = new Map();
    for (const id of Object.keys(after)) {
        if (!before[id]) continue;
        for (const [element, property, old, current] of caseDifferences(
            before[id],
            after[id],
        )) {
            const line = `${since} | ${cell(element)} | ${property} | ${cell(old)} -> ${cell(current)}`;
            grouped.set(line, [...(grouped.get(line) ?? []), id]);
        }
    }
    return [...grouped]
        .map(([line, ids]) => `${line} | ${ids.sort().join(', ')}`)
        .sort();
}

export function fencedBlock(lines) {
    return ['```measured-changes', ...lines, '```', ''].join('\n');
}

export function entryLines(markdown) {
    return new Set(
        [...markdown.matchAll(/^```measured-changes\n([\s\S]*?)^```/gm)]
            .flatMap(([, body]) => body.split('\n'))
            .map((line) => line.trim())
            .filter(Boolean),
    );
}

// History file names start with their timestamp, so name order is age order.
export function latestChangeEntry(entries, task) {
    return entries
        .filter(
            ({ text }) =>
                /^## .*· Change$/m.test(text) &&
                new RegExp(`^Task: ${task}$`, 'm').test(text),
        )
        .sort((a, b) => a.name.localeCompare(b.name))
        .at(-1);
}
