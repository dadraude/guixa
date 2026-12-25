/** What a section is searched by; `synonyms` is one comma-separated string, as in the language file. */
export type Searchable = { title: string; synonyms: string; group?: string };

// Accents are dropped as combining marks, not as diacritics: that would also eat the middle dot of "col·lecció".
const wordsOf = (text: string): string[] =>
    text
        .toLocaleLowerCase('ca')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .split(/[\s,'’]+/)
        .filter(Boolean);

// The least of an entry that holds every typed word: 0 its name, 1 with its synonyms, 2 with its group too.
function tierOf(
    { title, synonyms, group = '' }: Searchable,
    typed: readonly string[],
): number {
    const words: string[] = [];

    return [title, synonyms, group].findIndex((text) => {
        words.push(...wordsOf(text));

        return typed.every((start) =>
            words.some((word) => word.startsWith(start)),
        );
    });
}

/** The entries holding a word that begins with every typed word: best tier first, the given order within one. */
export function searchSections<T extends Searchable>(
    entries: readonly T[],
    query: string,
): T[] {
    const typed = wordsOf(query);

    return entries
        .map((entry) => ({ entry, tier: tierOf(entry, typed) }))
        .filter(({ tier }) => tier >= 0)
        .sort((left, right) => left.tier - right.tier)
        .map(({ entry }) => entry);
}
