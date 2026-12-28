export type NewsBlock =
    | { type: 'list'; items: string[] }
    | { type: 'paragraph'; text: string };

const listItem = /^[-*]\s+(.*)$/;

/** Lines starting with "- " or "* " are lists, the rest are paragraphs. Any markup stays as text. */
export function newsBlocks(text: string): NewsBlock[] {
    const blocks: NewsBlock[] = [];

    for (const line of text.split(/\r?\n/).map((raw) => raw.trim())) {
        if (line === '') continue;

        const item = listItem.exec(line)?.[1];
        if (item === undefined) {
            blocks.push({ type: 'paragraph', text: line });
            continue;
        }

        const last = blocks.at(-1);
        if (last?.type === 'list') {
            last.items.push(item);
            continue;
        }

        blocks.push({ type: 'list', items: [item] });
    }

    return blocks;
}
