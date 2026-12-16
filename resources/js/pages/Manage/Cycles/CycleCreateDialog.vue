<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form } from '@inertiajs/vue3';
import { nextTick, useTemplateRef, watch } from 'vue';
import CycleController from '@/actions/App/Http/Controllers/Manage/CycleController';
import InputError from '@/components/InputError.vue';
import NativeDialog from '@/components/manager/NativeDialog.vue';
import { useCycleOpening } from '@/composables/useCycleOpening';
import CycleOpeningDateStep from './CycleOpeningDateStep.vue';
import CycleOpeningProducerStep from './CycleOpeningProducerStep.vue';
import CycleOpeningSummary from './CycleOpeningSummary.vue';

const props = defineProps<{
    open: boolean;
    returnFocusTo: HTMLElement | null;
    opening?: App.Http.CycleOpeningRow | null;
    loadFailed?: boolean;
}>();
const emit = defineEmits<{ close: [] }>();

const cycleOpening = useCycleOpening(() => props.opening);
watch(
    () => props.open,
    (open) => open && cycleOpening.reset(),
);

const dateStep = useTemplateRef('dateStep');
const producerStep = useTemplateRef('producerStep');
const summary = useTemplateRef('summary');
const errorSummary = useTemplateRef('errorSummary');

// A step swaps the content under the manager's focus: move it to the new step's heading.
async function focusStep() {
    await nextTick();
    const kind = cycleOpening.step.value.kind;
    const target =
        kind === 'date'
            ? dateStep
            : kind === 'producer'
              ? producerStep
              : summary;
    target.value?.focusHeading();
}
// A date error moves the manager to the date step, but the alert keeps the focus.
let alertTakesFocus = false;
watch(cycleOpening.stepIndex, () => {
    if (alertTakesFocus) {
        return;
    }
    void focusStep();
});

async function showErrors() {
    // Let Inertia remove inert from the form before moving focus.
    await nextTick();
    alertTakesFocus = false;
    errorSummary.value?.focus({ preventScroll: true });
    errorSummary.value?.scrollIntoView({ block: 'center' });
}

// The date can only be fixed on its own step.
function showDateError(errors: Record<string, string>) {
    if (errors.pickup_date) {
        alertTakesFocus = true;
        cycleOpening.toDate();
    }
}
</script>

<template>
    <NativeDialog
        :open="open"
        class="cycle-opening-dialog scroll-pb-32"
        :title="trans('Open a cycle')"
        title-id="create-cycle-title"
        :return-focus-to="returnFocusTo"
        @close="emit('close')"
    >
        <Form
            v-if="open"
            v-bind="CycleController.store.form()"
            class="space-y-4"
            disable-while-processing
            novalidate
            @success="emit('close')"
            @error="showDateError"
            @finish="showErrors"
            v-slot="{ errors, processing }"
        >
            <div
                v-if="Object.keys(errors).length"
                ref="errorSummary"
                id="cycle-errors"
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
            <div role="status" data-test="opening-status">
                <p
                    v-if="!cycleOpening.ready.value && !loadFailed"
                    class="text-sm text-muted-foreground"
                >
                    {{ trans('Loading the cycle opening…') }}
                </p>
                <span v-if="cycleOpening.ready.value" class="sr-only">
                    {{
                        trans('Step :current of :total', {
                            current: String(
                                cycleOpening.position.value.current,
                            ),
                            total: String(cycleOpening.position.value.total),
                        })
                    }}
                </span>
            </div>
            <p
                v-if="loadFailed && !cycleOpening.ready.value"
                role="alert"
                class="text-sm text-destructive"
            >
                {{ trans('The cycle opening could not be loaded.') }}
            </p>
            <div v-show="cycleOpening.onDateStep.value">
                <CycleOpeningDateStep
                    ref="dateStep"
                    v-model:pickup-date="cycleOpening.pickupDate.value"
                    v-model:pickup-weekday="cycleOpening.pickupWeekday.value"
                    v-model:permanent="cycleOpening.permanent.value"
                    :producers="cycleOpening.producers.value"
                    :is-selected="cycleOpening.isProducerSelected"
                    :invalid="Boolean(errors.pickup_date)"
                    :ask-weekday="cycleOpening.askWeekday.value"
                    @toggle="cycleOpening.setProducer"
                    @next="
                        cycleOpening.canContinue.value && cycleOpening.next()
                    "
                />
            </div>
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
            <CycleOpeningSummary
                v-if="cycleOpening.isLast.value"
                ref="summary"
                :pickup-date="cycleOpening.pickupDate.value"
                :ask-weekday="cycleOpening.askWeekday.value"
                :pickup-weekday="cycleOpening.pickupWeekday.value"
                :permanent="cycleOpening.permanent.value"
                :producers="cycleOpening.selectedProducers.value"
                :is-selected="cycleOpening.isProductSelected"
                @edit="cycleOpening.toDate"
            />
            <!-- Posted from state: the steps that hold the choices are not always mounted. -->
            <input
                v-for="id in cycleOpening.payload.value.producerIds"
                :key="'producer-' + id"
                type="hidden"
                name="producer_ids[]"
                :value="id"
            />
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
                    data-test="cancel-opening"
                    @click="emit('close')"
                >
                    {{ trans('Cancel') }}
                </button>
                <button
                    v-if="cycleOpening.stepIndex.value > 0"
                    type="button"
                    class="manager-button manager-button-secondary"
                    data-test="previous-step"
                    @click="cycleOpening.previous"
                >
                    {{ trans('Previous') }}
                </button>
                <button
                    v-if="!cycleOpening.isLast.value"
                    type="button"
                    class="manager-button"
                    :disabled="!cycleOpening.canContinue.value"
                    data-test="next-step"
                    @click="cycleOpening.next"
                >
                    {{ trans('Next') }}
                </button>
                <button
                    v-else
                    type="submit"
                    class="manager-button"
                    :disabled="processing || !cycleOpening.canContinue.value"
                    data-test="open-cycle"
                >
                    {{ trans('Start cycle') }}
                </button>
            </div>
        </Form>
    </NativeDialog>
</template>
