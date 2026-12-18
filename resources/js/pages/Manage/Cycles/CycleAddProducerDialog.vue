<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form } from '@inertiajs/vue3';
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import CycleParticipantController from '@/actions/App/Http/Controllers/Manage/CycleParticipantController';
import InputError from '@/components/InputError.vue';
import NativeDialog from '@/components/manager/NativeDialog.vue';
import { useCycleOpening } from '@/composables/useCycleOpening';
import CycleOpeningProducerStep from './CycleOpeningProducerStep.vue';

type Opening = App.Http.CycleOpeningRow;

const props = defineProps<{
    open: boolean;
    cycle: App.Http.CycleRow | null;
    producer: App.Http.ProducerOptionRow | null;
    // The producer's products as its step starts, read when the dialog opens.
    products?: Opening['producers'][number]['products'] | null;
    loadFailed?: boolean;
    returnFocusTo: HTMLElement | null;
}>();
const emit = defineEmits<{ close: [] }>();

// The one-producer opening: the same step and choices as opening a cycle, without its date and summary.
const opening = computed<Opening | null>(() =>
    props.producer && props.products
        ? {
              referenceCycleId: null,
              suggestedPickupDate: null,
              weekday: null,
              producers: [
                  {
                      id: props.producer.id,
                      name: props.producer.name,
                      preselected: true,
                      products: props.products,
                  },
              ],
          }
        : null,
);
const cycleOpening = useCycleOpening(opening);
watch(
    () => props.open,
    (open) => open && cycleOpening.reset(),
);
// The producer is already chosen: go straight to its step.
watch(
    () =>
        cycleOpening.onDateStep.value &&
        cycleOpening.selectedProducers.value.length > 0,
    (skip) => skip && cycleOpening.next(),
    { immediate: true },
);

const producerStep = useTemplateRef('producerStep');
const errorSummary = useTemplateRef('errorSummary');

watch(
    () => cycleOpening.currentProducer.value?.id,
    async (id) => {
        if (id) {
            await nextTick();
            producerStep.value?.focusHeading();
        }
    },
);

async function showErrors() {
    // Let Inertia remove inert from the form before moving focus.
    await nextTick();
    errorSummary.value?.focus({ preventScroll: true });
    errorSummary.value?.scrollIntoView({ block: 'center' });
}
</script>

<template>
    <NativeDialog
        :open="open"
        class="add-producer-dialog scroll-pb-32"
        :title="trans('Add a producer')"
        title-id="add-producer-title"
        :return-focus-to="returnFocusTo"
        @close="emit('close')"
    >
        <Form
            v-if="open && cycle && producer"
            v-bind="
                CycleParticipantController.store.form({
                    cycle: cycle.id,
                    producer: producer.id,
                })
            "
            class="space-y-4"
            disable-while-processing
            novalidate
            @success="emit('close')"
            @finish="showErrors"
            v-slot="{ errors, processing }"
        >
            <div
                v-if="Object.keys(errors).length"
                ref="errorSummary"
                id="add-producer-errors"
                role="alert"
                tabindex="-1"
                class="space-y-1 rounded-lg border border-destructive p-2"
            >
                <InputError
                    v-for="message in new Set(Object.values(errors))"
                    :key="message"
                    :message="message"
                />
            </div>
            <div role="status" data-test="add-producer-status">
                <p
                    v-if="!cycleOpening.ready.value && !loadFailed"
                    class="text-sm text-muted-foreground"
                >
                    {{ trans('Loading the cycle opening…') }}
                </p>
            </div>
            <p
                v-if="loadFailed && !cycleOpening.ready.value"
                role="alert"
                class="text-sm text-destructive"
            >
                {{ trans('The cycle opening could not be loaded.') }}
            </p>
            <CycleOpeningProducerStep
                v-if="cycleOpening.currentProducer.value"
                ref="producerStep"
                :key="cycleOpening.currentProducer.value.id"
                :producer="cycleOpening.currentProducer.value"
                v-model:search="cycleOpening.currentSearch.value"
                :visible-products="cycleOpening.visibleProducts.value"
                :is-selected="cycleOpening.isCurrentProductSelected"
                @toggle="cycleOpening.setCurrentProduct"
                @select-all="cycleOpening.selectAllCurrent"
                @select-none="cycleOpening.selectNoneCurrent"
            />
            <!-- Posted from state, as when a cycle is opened. -->
            <input
                v-for="id in cycleOpening.payload.value.excludedProductIds"
                :key="'excluded-' + id"
                type="hidden"
                name="excluded_product_ids[]"
                :value="id"
            />
            <input
                v-for="id in cycleOpening.payload.value.includedProductIds"
                :key="'included-' + id"
                type="hidden"
                name="included_product_ids[]"
                :value="id"
            />
            <div
                class="cycle-opening-footer sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-card py-2"
            >
                <button
                    type="button"
                    class="manager-button manager-button-secondary"
                    data-test="cancel-add-producer"
                    @click="emit('close')"
                >
                    {{ trans('Cancel') }}
                </button>
                <button
                    type="submit"
                    class="manager-button"
                    :disabled="processing || !cycleOpening.ready.value"
                    data-test="confirm-add-producer"
                >
                    {{ trans('Add to the cycle') }}
                </button>
            </div>
        </Form>
    </NativeDialog>
</template>
