import { trans } from 'laravel-vue-i18n';
import { computed, reactive, ref, toValue, watch } from 'vue';
import type { MaybeRefOrGetter } from 'vue';

type Opening = App.Http.CycleOpeningRow;
type OpeningProducer = Opening['producers'][number];

export type OpeningStep =
    | { kind: 'date' }
    | { kind: 'producer'; producer: OpeningProducer }
    | { kind: 'summary' };

export const weekdayOptions = () =>
    [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
    ].map((day, index) => ({ value: String(index + 1), label: trans(day) }));

/**
 * State machine of the step-by-step opening. It keeps its own copy of the `opening`
 * snapshot: the prop is lazy, so the redirect after a server error drops it while the
 * manager still needs the summary. `reset()` does not take the current prop: the owner
 * (Index) clears the opening on open and close and delivers the new one. The snapshot is only read, never mutated, so a
 * producer that is removed and selected again reseeds from it.
 */
export function useCycleOpening(
    source: MaybeRefOrGetter<Opening | null | undefined>,
) {
    const snapshot = ref<Opening | null>(null);
    const seeded = ref(false);
    const stepIndex = ref(0);
    const pickupDateInput = ref<string | null>(null);
    const pickupWeekday = ref('1');
    const permanent = ref<string | null>(null);
    const selectedIds = ref<string[]>([]);
    const choices = reactive(new Map<string, Set<string>>());
    // Per producer step; it only filters the list and never touches `choices` or the payload.
    const searches = reactive(new Map<string, string>());

    const ready = computed(() => snapshot.value !== null);
    const producers = computed(() => snapshot.value?.producers ?? []);
    const askWeekday = computed(
        () => snapshot.value !== null && snapshot.value.weekday === null,
    );
    const pickupDate = computed({
        get: () =>
            pickupDateInput.value ?? snapshot.value?.suggestedPickupDate ?? '',
        set: (value: string) => (pickupDateInput.value = value),
    });
    // The server revalidates; this only keeps the manager from confirming an unanswered question.
    const canContinue = computed(
        () =>
            ready.value &&
            pickupDate.value !== '' &&
            (!askWeekday.value || permanent.value !== null),
    );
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
    const onDateStep = computed(() => step.value.kind === 'date');
    const isLast = computed(() => step.value.kind === 'summary');
    const position = computed(() => ({
        current: Math.min(stepIndex.value, steps.value.length - 1) + 1,
        total: steps.value.length,
    }));

    function isProducerSelected(producerId: string) {
        return selectedIds.value.includes(producerId);
    }

    function setProducer(producer: OpeningProducer, selected: boolean) {
        if (!selected) {
            selectedIds.value = selectedIds.value.filter(
                (id) => id !== producer.id,
            );
            choices.delete(producer.id);
            searches.delete(producer.id);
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

    function setCurrentProduct(productId: string, selected: boolean) {
        const chosen = choices.get(currentProducer.value?.id ?? '');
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
        return isProductSelected(currentProducer.value?.id ?? '', productId);
    }

    const currentSearch = computed({
        get: () => searches.get(currentProducer.value?.id ?? '') ?? '',
        set: (value: string) => {
            if (currentProducer.value) {
                searches.set(currentProducer.value.id, value);
            }
        },
    });

    // Case and accents do not matter, on the query and on the name alike.
    const fold = (text: string) =>
        text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

    // The id is not shown in the list, so only an exact id counts: a substring of a UUID matches unrelated products.
    const visibleProducts = computed(() => {
        const needle = fold(currentSearch.value.trim());
        const products = currentProducer.value?.products ?? [];
        return products.filter(
            (product) =>
                fold(product.name).includes(needle) ||
                product.id.toLocaleLowerCase() === needle,
        );
    });

    // Both ignore the search: they act on every product of the producer, not on the visible ones. Select all only adds, so an inactive product the manager included stays.
    function selectAllCurrent() {
        const chosen = choices.get(currentProducer.value?.id ?? '');
        if (!chosen || !currentProducer.value) {
            return;
        }
        currentProducer.value.products
            .filter((product) => product.active)
            .forEach((product) => chosen.add(product.id));
    }

    function selectNoneCurrent() {
        choices.get(currentProducer.value?.id ?? '')?.clear();
    }

    // Preselection applies once per opening: a later snapshot must not undo the manager's choices.
    function take(opening: Opening | null | undefined) {
        if (!opening) {
            return;
        }
        snapshot.value = opening;
        if (seeded.value) {
            return;
        }
        seeded.value = true;
        opening.producers
            .filter((producer) => producer.preselected)
            .forEach((producer) => setProducer(producer, true));
    }

    watch(() => toValue(source), take, { immediate: true, flush: 'sync' });

    function next() {
        stepIndex.value = Math.min(stepIndex.value + 1, steps.value.length - 1);
    }

    function previous() {
        stepIndex.value = Math.max(stepIndex.value - 1, 0);
    }

    function toDate() {
        stepIndex.value = 0;
    }

    function reset() {
        stepIndex.value = 0;
        pickupDateInput.value = null;
        pickupWeekday.value = '1';
        permanent.value = null;
        selectedIds.value = [];
        choices.clear();
        searches.clear();
        seeded.value = false;
        snapshot.value = null;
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
        pickupWeekday,
        permanent,
        askWeekday,
        canContinue,
        selectedProducers,
        step,
        position,
        currentProducer,
        onDateStep,
        isLast,
        stepIndex,
        isProducerSelected,
        setProducer,
        isProductSelected,
        isCurrentProductSelected,
        setCurrentProduct,
        currentSearch,
        visibleProducts,
        selectAllCurrent,
        selectNoneCurrent,
        next,
        previous,
        toDate,
        reset,
        payload,
    };
}
