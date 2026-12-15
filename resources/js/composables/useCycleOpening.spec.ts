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

// The dialog spec proves the screens; this proves the lifetime rules of a snapshot across openings.
describe('useCycleOpening', () => {
    it('ignores the snapshot an earlier opening left behind and seeds from the first new one', () => {
        const source = ref<App.Http.CycleOpeningRow | undefined>(opening(true));
        const state = useCycleOpening(source);
        expect(state.payload.value.producerIds).toEqual(['baker']);

        state.reset();
        expect(state.ready.value).toBe(false);
        expect(state.payload.value.producerIds).toEqual([]);
        source.value = opening(false);
        expect(state.ready.value).toBe(true);
        expect(state.payload.value.producerIds).toEqual([]);
    });
});
