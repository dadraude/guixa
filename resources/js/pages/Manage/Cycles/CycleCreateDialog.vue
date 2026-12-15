<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form } from '@inertiajs/vue3';
import { nextTick, useTemplateRef, watch } from 'vue';
import CycleController from '@/actions/App/Http/Controllers/Manage/CycleController';
import FormSelect from '@/components/FormSelect.vue';
import { Label } from '@/components/ui/label';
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
}>();
const emit = defineEmits<{ close: [] }>();
const weekdays = [
    trans('Monday'),
    trans('Tuesday'),
    trans('Wednesday'),
    trans('Thursday'),
    trans('Friday'),
    trans('Saturday'),
    trans('Sunday'),
];
const weekdayOptions = weekdays.map((label, index) => ({
    value: String(index + 1),
    label,
}));

const cycleOpening = useCycleOpening(() => props.opening);
watch(
    () => props.open,
    (open) => open && cycleOpening.reset(),
);

const errorSummary = useTemplateRef('errorSummary');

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
        class="scroll-pb-32"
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
            <p
                v-if="!cycleOpening.ready.value"
                role="status"
                class="text-sm text-muted-foreground"
                data-test="opening-loading"
            >
                {{ trans('Loading the cycle opening…') }}
            </p>
            <div
                v-show="cycleOpening.step.value.kind === 'date'"
                class="space-y-4"
            >
                <CycleOpeningDateStep
                    v-model:pickup-date="cycleOpening.pickupDate.value"
                    :producers="cycleOpening.producers.value"
                    :is-selected="cycleOpening.isProducerSelected"
                    :invalid="Boolean(errors.pickup_date)"
                    @toggle="cycleOpening.setProducer"
                />
                <template v-if="cycleOpening.weekday.value === null">
                    <div class="grid gap-2">
                        <Label for="cycle-weekday">{{
                            trans('Pickup weekday')
                        }}</Label>
                        <FormSelect
                            id="cycle-weekday"
                            name="pickup_weekday"
                            required
                            :options="weekdayOptions"
                            :default-value="weekdayOptions[0]?.value"
                            class="w-full"
                        />
                    </div>
                    <fieldset class="grid gap-1">
                        <legend class="text-sm font-medium">
                            {{ trans('Will this weekday be permanent?') }}
                        </legend>
                        <label class="flex items-center gap-2"
                            ><input
                                type="radio"
                                name="permanent"
                                value="1"
                                required
                            />
                            {{ trans('Yes, for the cooperative') }}</label
                        >
                        <label class="flex items-center gap-2"
                            ><input type="radio" name="permanent" value="0" />
                            {{ trans('Only for this cycle') }}</label
                        >
                    </fieldset>
                </template>
            </div>
            <CycleOpeningProducerStep
                v-if="cycleOpening.currentProducer.value"
                :key="cycleOpening.currentProducer.value.id"
                :producer="cycleOpening.currentProducer.value"
                :is-selected="cycleOpening.isCurrentProductSelected"
                @toggle="cycleOpening.setCurrentProduct"
            />
            <CycleOpeningSummary
                v-if="cycleOpening.step.value.kind === 'summary'"
                :pickup-date="cycleOpening.pickupDate.value"
                :producers="cycleOpening.selectedProducers.value"
                :is-selected="cycleOpening.isProductSelected"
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
                class="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-card py-2"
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
                    :disabled="!cycleOpening.ready.value"
                    data-test="next-step"
                    @click="cycleOpening.next"
                >
                    {{ trans('Next') }}
                </button>
                <button
                    v-else
                    type="submit"
                    class="manager-button"
                    :disabled="processing"
                    data-test="open-cycle"
                >
                    {{ trans('Start cycle') }}
                </button>
            </div>
        </Form>
    </NativeDialog>
</template>
