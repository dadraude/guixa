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
});
