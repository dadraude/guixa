import { describe, expect, it } from 'vite-plus/test';
import { ref } from 'vue';
import { useCycleOpening } from './useCycleOpening';

const product = (id: string, active: boolean, selected: boolean) => ({
    id,
    name: id,
    unit: 'u',
    active,
    selected,
    new: false,
});
const opening: App.Http.CycleOpeningRow = {
    referenceCycleId: null,
    suggestedPickupDate: '2026-11-12',
    weekday: 4,
    producers: [
        {
            id: 'baker',
            name: 'Forn',
            preselected: false,
            products: [
                product('bread', true, true),
                product('cake', false, false),
            ],
        },
        {
            id: 'dairy',
            name: 'Formatges',
            preselected: false,
            products: [product('goat', true, true)],
        },
    ],
};

describe('useCycleOpening', () => {
    it('derives exclusions of active products and inclusions of inactive ones per selected producer', () => {
        const state = useCycleOpening(opening);
        state.setProducer(opening.producers[0], true);
        state.setProduct('baker', 'bread', false);
        state.setProduct('baker', 'cake', true);

        expect(state.payload.value).toEqual({
            producerIds: ['baker'],
            excludedProductIds: ['bread'],
            includedProductIds: ['cake'],
        });
    });

    it('keeps the choices of producers that stay and reseeds a producer selected again', () => {
        const state = useCycleOpening(opening);
        state.setProducer(opening.producers[0], true);
        state.setProducer(opening.producers[1], true);
        state.setProduct('baker', 'cake', true);
        state.setProduct('dairy', 'goat', false);
        state.setProducer(opening.producers[1], false);

        expect(state.payload.value.includedProductIds).toEqual(['cake']);
        expect(state.payload.value.excludedProductIds).toEqual([]);
        state.setProducer(opening.producers[1], true);
        expect(state.isProductSelected('dairy', 'goat')).toBe(true);
    });

    it('steps through date, one step per selected producer and the summary, even for a producer without products', () => {
        const state = useCycleOpening(
            ref({
                ...opening,
                producers: [
                    {
                        id: 'empty',
                        name: 'Hort',
                        preselected: false,
                        products: [],
                    },
                ],
            }),
        );
        state.setProducer(state.producers.value[0], true);
        expect(state.step.value.kind).toBe('date');
        state.next();
        expect(state.currentProducer.value?.id).toBe('empty');
        state.next();
        expect(state.step.value.kind).toBe('summary');
        state.next();
        expect(state.isLast.value).toBe(true);
        expect(state.payload.value.excludedProductIds).toEqual([]);
    });

    it('is not ready until the opening arrives, then suggests its pickup date until edited', () => {
        const source = ref<App.Http.CycleOpeningRow | undefined>(undefined);
        const state = useCycleOpening(source);
        expect(state.ready.value).toBe(false);
        source.value = opening;
        expect(state.ready.value).toBe(true);
        expect(state.pickupDate.value).toBe('2026-11-12');
        state.pickupDate.value = '2026-12-03';
        expect(state.pickupDate.value).toBe('2026-12-03');
        state.reset();
        expect(state.pickupDate.value).toBe('2026-11-12');
    });
});
