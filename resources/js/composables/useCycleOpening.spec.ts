import { describe, expect, it } from 'vite-plus/test';
import { ref } from 'vue';
import { useCycleOpening } from './useCycleOpening';

const opening = (preselected: boolean): App.Http.CycleOpeningRow => ({
    referenceCycleId: null,
    suggestedPickupDate: '2026-11-12',
    weekday: 4,
    producers: [
        {
            id: 'baker',
            name: 'Forn',
            preselected,
            products: [
                {
                    id: 'bread',
                    name: 'Pa',
                    unit: 'u',
                    active: true,
                    selected: true,
                    new: false,
                },
            ],
        },
    ],
});

// The dialog spec proves the screens; this proves the ordering the screens cannot reach.
describe('useCycleOpening', () => {
    it('applies the preselection once per opening, so a later snapshot keeps the manager’s choice', () => {
        const source = ref<App.Http.CycleOpeningRow | undefined>(undefined);
        const state = useCycleOpening(source);
        source.value = opening(true);
        expect(state.payload.value.producerIds).toEqual(['baker']);
        state.setProducer(state.producers.value[0], false);
        source.value = opening(true);
        expect(state.payload.value.producerIds).toEqual([]);
        state.reset();
        expect(state.payload.value.producerIds).toEqual(['baker']);
    });

    it('keeps its snapshot when the source disappears and takes a new one on reset', () => {
        const source = ref<App.Http.CycleOpeningRow | undefined>(
            opening(false),
        );
        const state = useCycleOpening(source);
        source.value = undefined;
        expect(state.ready.value).toBe(true);
        state.reset();
        expect(state.ready.value).toBe(false);
    });
});
