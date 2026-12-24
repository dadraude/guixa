import { describe, expect, it } from 'vite-plus/test';
import { matchByName } from './sectionSearch';

const names = ['Inici', 'Les meves cistelles', 'Cistelles', 'Estoc disponible'];

describe('section search matching', () => {
    it.each([
        ['', names],
        ['cist', ['Les meves cistelles', 'Cistelles']],
        ['  MEV  CIST ', ['Les meves cistelles']],
        ['istelles', []],
        ['cist estoc', []],
    ])(
        'matches %o by the beginning of the words of a name (R10)',
        (query, expected) => {
            const found = matchByName(
                names.map((title) => ({ title })),
                query,
            );

            expect(found.map((entry) => entry.title)).toEqual(expected);
        },
    );
});
