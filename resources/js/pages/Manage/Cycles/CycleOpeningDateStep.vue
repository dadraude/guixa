<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { useTemplateRef } from 'vue';
import FormSelect from '@/components/FormSelect.vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { weekdayOptions } from '@/composables/useCycleOpening';

type Producer = App.Http.CycleOpeningRow['producers'][number];

const pickupDate = defineModel<string>('pickupDate', { required: true });
const pickupWeekday = defineModel<string>('pickupWeekday', { required: true });
const permanent = defineModel<string | null>('permanent', { required: true });
defineProps<{
    producers: Producer[];
    isSelected: (producerId: string) => boolean;
    invalid: boolean;
    askWeekday: boolean;
}>();
const emit = defineEmits<{
    toggle: [producer: Producer, selected: boolean];
    next: [];
}>();
const heading = useTemplateRef('heading');
defineExpose({ focusHeading: () => heading.value?.focus() });
</script>

<template>
    <div class="space-y-4">
        <h3 ref="heading" tabindex="-1" class="font-semibold outline-none">
            {{ trans('Date and producers') }}
        </h3>
        <div class="grid gap-2">
            <Label for="pickup-date">{{ trans('Pickup date') }}</Label>
            <!-- The date is the form's only implicit-submission field: Enter must step forward, not post early. -->
            <Input
                id="pickup-date"
                name="pickup_date"
                v-model="pickupDate"
                type="date"
                :aria-invalid="invalid"
                :aria-describedby="invalid ? 'cycle-errors' : undefined"
                required
                autofocus
                @keydown.enter.prevent="emit('next')"
            />
        </div>
        <template v-if="askWeekday">
            <div class="grid gap-2">
                <Label for="cycle-weekday">{{ trans('Pickup weekday') }}</Label>
                <FormSelect
                    id="cycle-weekday"
                    v-model="pickupWeekday"
                    name="pickup_weekday"
                    required
                    :options="weekdayOptions()"
                    class="w-full"
                />
            </div>
            <fieldset class="grid gap-1">
                <legend class="text-sm font-medium">
                    {{ trans('Will this weekday be permanent?') }}
                </legend>
                <label class="flex min-h-11 items-center gap-2"
                    ><input
                        v-model="permanent"
                        type="radio"
                        name="permanent"
                        value="1"
                    />
                    {{ trans('Yes, for the cooperative') }}</label
                >
                <label class="flex min-h-11 items-center gap-2"
                    ><input
                        v-model="permanent"
                        type="radio"
                        name="permanent"
                        value="0"
                    />
                    {{ trans('Only for this cycle') }}</label
                >
            </fieldset>
        </template>
        <fieldset class="min-w-0 space-y-2">
            <legend class="text-sm font-semibold">
                {{ trans('Participating producers') }}
            </legend>
            <p
                v-if="producers.length === 0"
                class="text-sm text-muted-foreground"
            >
                {{ trans('There are no active producers.') }}
            </p>
            <div
                class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2"
            >
                <label
                    v-for="producer in producers"
                    :key="producer.id"
                    class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input px-4 py-2 text-sm font-medium has-checked:border-primary has-checked:bg-secondary has-checked:text-secondary-foreground"
                >
                    <input
                        type="checkbox"
                        :value="producer.id"
                        :checked="isSelected(producer.id)"
                        class="shrink-0 accent-primary"
                        @change="
                            emit(
                                'toggle',
                                producer,
                                ($event.target as HTMLInputElement).checked,
                            )
                        "
                    />
                    <span class="wrap-anywhere">{{ producer.name }}</span>
                </label>
            </div>
        </fieldset>
    </div>
</template>
