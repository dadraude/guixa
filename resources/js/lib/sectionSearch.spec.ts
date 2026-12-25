import { describe, expect, it } from 'vite-plus/test';
import { navigationGroupsFor } from '@/composables/useAppNavigation';
import dictionary from '../../../lang/ca.json';
import { searchSections } from './sectionSearch';

const catalan = (key: string) => (dictionary as Record<string, string>)[key]!;

// The menu of the roles in the words of the real Catalan file.
const menuOf = (...roles: string[]) =>
    navigationGroupsFor(roles.map((role) => ({ role }))).flatMap((group) =>
        group.items.map((item) => ({
            title: catalan(item.title),
            synonyms: catalan(`navigation.synonyms.${item.id}`),
            group: group.title && catalan(group.title),
        })),
    );

const titles = (entries: { title: string }[]) =>
    entries.map((entry) => entry.title);

describe('section search matching', () => {
    it('FAMILIA finds Unitats de convivència', () => {
        const manager = menuOf('manager');

        expect(titles(searchSections(manager, 'FAMILIA'))).toEqual([
            'Unitats de convivència',
        ]);
        expect(titles(searchSections(manager, 'saldo'))).toEqual([
            'Unitats de convivència',
        ]);
        expect(titles(searchSections(menuOf('member'), 'saldo'))).toEqual([
            'Moneder',
        ]);
    });

    it('lists "estoc" matches by name before matches by group, each with its group (S11)', () => {
        const found = searchSections(menuOf('member', 'manager'), 'estoc');

        expect(found.map((entry) => [entry.title, entry.group])).toEqual([
            ['Estoc disponible', 'La meva unitat'],
            ['Estoc', 'Catàleg i estoc'],
            ['Productors', 'Catàleg i estoc'],
            ['Envasos retornables', 'Catàleg i estoc'],
        ]);
    });

    const entries = [
        {
            title: 'Les meves cistelles',
            synonyms: 'recollida, compra',
            group: 'La meva unitat',
        },
        {
            title: 'Cistelles',
            synonyms: 'recollida, cobrament',
            group: 'Cooperativa',
        },
        { title: 'Preu d’estoc', synonyms: 'preu,sostre' },
    ];
    const all = titles(entries);

    it.each([
        ['', all],
        ['cist', ['Les meves cistelles', 'Cistelles']],
        ['  MEV  CIST ', ['Les meves cistelles']],
        ['istelles', []],
        ['cist estoc', []],
        ['CÒBRA', ['Cistelles']],
        ["d'estoc", ['Preu d’estoc']],
        ['sostre', ['Preu d’estoc']],
        ['cobra cooper', ['Cistelles']],
    ])(
        'matches %o by the beginning of the words of a name, synonym or group (R11)',
        (query, expected) => {
            expect(titles(searchSections(entries, query))).toEqual(expected);
        },
    );

    it('orders name matches, then synonym matches, then group matches, keeping the given order within each (R11)', () => {
        const found = searchSections(
            [
                { title: 'Horari', synonyms: '', group: 'Salut' },
                { title: 'Moneder', synonyms: 'saldo' },
                { title: 'Sala', synonyms: '' },
                { title: 'Caixa', synonyms: 'sal' },
                { title: 'Salari', synonyms: '' },
            ],
            'sal',
        );

        expect(titles(found)).toEqual([
            'Sala',
            'Salari',
            'Moneder',
            'Caixa',
            'Horari',
        ]);
    });
});
