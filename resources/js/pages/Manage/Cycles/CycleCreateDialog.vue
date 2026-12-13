<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form } from '@inertiajs/vue3';
import { nextTick, useTemplateRef } from 'vue';
import CycleController from '@/actions/App/Http/Controllers/Manage/CycleController';
import FormSelect from '@/components/FormSelect.vue';
import InputError from '@/components/InputError.vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import NativeDialog from '@/components/manager/NativeDialog.vue';
import CycleProductPicker from '@/components/manager/CycleProductPicker.vue';

defineProps<{
    open: boolean;
    returnFocusTo: HTMLElement | null;
    producers: App.Http.ProducerOptionRow[];
    pickupWeekday: number | null;
    suggestedPickupDate: string | null;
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
            <div class="grid gap-2">
                <Label for="pickup-date">{{ trans('Pickup date') }}</Label>
                <Input
                    id="pickup-date"
                    name="pickup_date"
                    type="date"
                    :default-value="suggestedPickupDate ?? ''"
                    :aria-invalid="Boolean(errors.pickup_date)"
                    :aria-describedby="
                        errors.pickup_date ? 'cycle-errors' : undefined
                    "
                    required
                    autofocus
                />
            </div>
            <template v-if="pickupWeekday === null">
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
            <CycleProductPicker :producers="producers" />
            <div
                class="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-card py-2"
            >
                <button
                    type="button"
                    class="manager-button manager-button-secondary"
                    @click="emit('close')"
                >
                    {{ trans('Cancel') }}
                </button>
                <button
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
