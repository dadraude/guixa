import { describe, expect, it } from 'vite-plus/test';
import { useCycleOpening } from '@/composables/useCycleOpening';

const loaf = (id: string, name: string, active = true) => ({
    id,
    name,
    unit: 'peça',
    active,
    selected: active,
    new: false,
});

const bakerProducts = () => [
    loaf('rye', 'Pa de sègol'),
    ...Array.from({ length: 29 }, (_, i) => loaf(`p${i}`, `Pa ${i}`)),
    loaf('cake', 'Coca de sucre', false),
];

const opening = (): App.Http.CycleOpeningRow => ({
    referenceCycleId: null,
    suggestedPickupDate: '2026-11-12',
    weekday: 4,
    producers: [
        {
            id: 'baker',
            name: 'Forn',
            preselected: true,
            products: bakerProducts(),
        },
        {
            id: 'dairy',
            name: 'Formatges',
            preselected: true,
            products: [loaf('goat', 'Formatge de cabra')],
        },
    ],
});

const onBakerStep = () => {
    const cycle = useCycleOpening(opening());
    cycle.next();
    return cycle;
};

const chosenIds = (cycle: ReturnType<typeof onBakerStep>) =>
    bakerProducts()
        .filter((product) => cycle.isCurrentProductSelected(product.id))
        .map((product) => product.id);

describe('useCycleOpening product search', () => {
    it('S97: search keeps selections; select none then all ignores it and leaves the inactive cake unchecked', () => {
        const cycle = onBakerStep();
        cycle.currentSearch.value = 'sègol';
        expect(cycle.visibleProducts.value.map((p) => p.id)).toEqual(['rye']);

        cycle.setCurrentProduct('rye', false);
        cycle.currentSearch.value = '';
        expect(cycle.isCurrentProductSelected('rye')).toBe(false);
        expect(chosenIds(cycle)).toHaveLength(29);

        cycle.currentSearch.value = 'sègol';
        cycle.selectNoneCurrent();
        expect(chosenIds(cycle)).toEqual([]);
        cycle.selectAllCurrent();
        cycle.currentSearch.value = '';
        expect(chosenIds(cycle)).toHaveLength(30);
        expect(cycle.isCurrentProductSelected('cake')).toBe(false);
    });

    it("next and previous keep each producer's choices and search; the search never changes the payload (R4a)", () => {
        const cycle = onBakerStep();
        const withoutSearch = () => JSON.stringify(cycle.payload.value);
        cycle.setCurrentProduct('rye', false);
        const before = withoutSearch();

        cycle.currentSearch.value = 'sègol';
        expect(withoutSearch()).toBe(before);

        cycle.next();
        expect(cycle.currentSearch.value).toBe('');
        cycle.currentSearch.value = 'cabra';
        cycle.previous();
        expect(cycle.currentSearch.value).toBe('sègol');
        expect(cycle.isCurrentProductSelected('rye')).toBe(false);
        cycle.next();
        expect(cycle.currentSearch.value).toBe('cabra');
        expect(withoutSearch()).toBe(before);
    });

    it('matches the id only exactly, never as a substring, and names ignoring case and accents (R4a)', () => {
        const cycle = useCycleOpening({
            ...opening(),
            producers: [
                {
                    id: 'baker',
                    name: 'Forn',
                    preselected: true,
                    products: [
                        loaf(
                            '3f2a9c1e-7b4d-4e0a-8c55-0d1e2f3a4b5c',
                            'Pa de sègol',
                        ),
                        loaf('9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', 'Mel'),
                    ],
                },
            ],
        });
        cycle.next();
        const shown = () => cycle.visibleProducts.value.map((p) => p.name);

        cycle.currentSearch.value = 'a';
        expect(shown()).toEqual(['Pa de sègol']);
        cycle.currentSearch.value = 'f';
        expect(shown()).toEqual([]);
        cycle.currentSearch.value = '9B1DEB4D-3B7D-4BAD-9BDD-2B0D7B3DCB6D';
        expect(shown()).toEqual(['Mel']);
        cycle.currentSearch.value = 'SEGOL';
        expect(shown()).toEqual(['Pa de sègol']);
    });

    it('select all only adds the active products and keeps an included inactive one (R4a)', () => {
        const cycle = onBakerStep();
        cycle.setCurrentProduct('cake', true);
        cycle.selectAllCurrent();

        expect(cycle.isCurrentProductSelected('cake')).toBe(true);
        expect(chosenIds(cycle)).toHaveLength(31);
    });
});
