const wordsOf = (text: string): string[] =>
    text.toLocaleLowerCase('ca').split(/\s+/).filter(Boolean);

/** The entries whose name has a word beginning with every typed word, in the given order. */
export function matchByName<T extends { title: string }>(
    entries: readonly T[],
    query: string,
): T[] {
    const typed = wordsOf(query);

    return entries.filter((entry) => {
        const words = wordsOf(entry.title);

        return typed.every((start) =>
            words.some((word) => word.startsWith(start)),
        );
    });
}
