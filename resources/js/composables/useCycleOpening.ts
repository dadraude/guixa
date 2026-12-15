import { computed, reactive, ref } from 'vue';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';

type Opening = App.Http.CycleOpeningRow;
type OpeningProducer = Opening['producers'][number];

export type OpeningStep =
    | { kind: 'date' }
    | { kind: 'producer'; producer: OpeningProducer }
    | { kind: 'summary' };

/**
 * State machine of the step-by-step opening. The `opening` snapshot is only read,
 * never mutated, so a producer that is removed and selected again reseeds from it.
 */
export function useCycleOpening(
    source: MaybeRefOrGetter<Opening | null | undefined>,
) {
    const stepIndex = ref(0);
    const pickupDateInput = ref<string | null>(null);
    const selectedIds = ref<string[]>([]);
    const choices = reactive(new Map<string, Set<string>>());

    const ready = computed(() => Boolean(toValue(source)));
    const producers = computed(() => toValue(source)?.producers ?? []);
    const pickupDate = computed({
        get: () =>
            pickupDateInput.value ?? toValue(source)?.suggestedPickupDate ?? '',
        set: (value: string) => (pickupDateInput.value = value),
    });
    const selectedProducers = computed(() =>
        producers.value.filter((producer) =>
            selectedIds.value.includes(producer.id),
        ),
    );
    const steps = computed<OpeningStep[]>(() => [
        { kind: 'date' },
        ...selectedProducers.value.map((producer) => ({
            kind: 'producer' as const,
            producer,
        })),
        { kind: 'summary' },
    ]);
    const step = computed(
        () => steps.value[Math.min(stepIndex.value, steps.value.length - 1)],
    );
    const currentProducer = computed(() =>
        step.value.kind === 'producer' ? step.value.producer : null,
    );
    const isLast = computed(() => step.value.kind === 'summary');

    function isProducerSelected(producerId: string) {
        return selectedIds.value.includes(producerId);
    }

    function setProducer(producer: OpeningProducer, selected: boolean) {
        if (!selected) {
            selectedIds.value = selectedIds.value.filter(
                (id) => id !== producer.id,
            );
            choices.delete(producer.id);
            return;
        }
        if (isProducerSelected(producer.id)) {
            return;
        }
        selectedIds.value = [...selectedIds.value, producer.id];
        choices.set(
            producer.id,
            new Set(
                producer.products
                    .filter((product) => product.selected)
                    .map((product) => product.id),
            ),
        );
    }

    function isProductSelected(producerId: string, productId: string) {
        return choices.get(producerId)?.has(productId) ?? false;
    }

    function setProduct(
        producerId: string,
        productId: string,
        selected: boolean,
    ) {
        const chosen = choices.get(producerId);
        if (!chosen) {
            return;
        }
        if (selected) {
            chosen.add(productId);
        } else {
            chosen.delete(productId);
        }
    }

    function isCurrentProductSelected(productId: string) {
        const producer = currentProducer.value;
        return producer ? isProductSelected(producer.id, productId) : false;
    }

    function setCurrentProduct(productId: string, selected: boolean) {
        const producer = currentProducer.value;
        if (producer) {
            setProduct(producer.id, productId, selected);
        }
    }

    function next() {
        stepIndex.value = Math.min(stepIndex.value + 1, steps.value.length - 1);
    }

    function previous() {
        stepIndex.value = Math.max(stepIndex.value - 1, 0);
    }

    function reset() {
        stepIndex.value = 0;
        pickupDateInput.value = null;
        selectedIds.value = [];
        choices.clear();
    }

    // The server revalidates every id; this is what the summary shows and what is posted.
    const payload = computed(() => {
        const excluded: string[] = [];
        const included: string[] = [];
        for (const producer of selectedProducers.value) {
            for (const product of producer.products) {
                const chosen = isProductSelected(producer.id, product.id);
                if (product.active && !chosen) {
                    excluded.push(product.id);
                }
                if (!product.active && chosen) {
                    included.push(product.id);
                }
            }
        }
        return {
            producerIds: selectedProducers.value.map((producer) => producer.id),
            excludedProductIds: excluded,
            includedProductIds: included,
        };
    });

    return {
        ready,
        producers,
        pickupDate,
        weekday: computed(() => toValue(source)?.weekday ?? null),
        selectedProducers,
        step,
        currentProducer,
        isLast,
        stepIndex,
        isProducerSelected,
        setProducer,
        isProductSelected,
        isCurrentProductSelected,
        setCurrentProduct,
        setProduct,
        next,
        previous,
        reset,
        payload,
    };
}
