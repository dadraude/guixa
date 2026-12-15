<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Producer = App.Http.CycleOpeningRow['producers'][number];

const pickupDate = defineModel<string>('pickupDate', { required: true });
defineProps<{
    producers: Producer[];
    isSelected: (producerId: string) => boolean;
    invalid: boolean;
}>();
const emit = defineEmits<{ toggle: [producer: Producer, selected: boolean] }>();
</script>

<template>
    <div class="space-y-4">
        <div class="grid gap-2">
            <Label for="pickup-date">{{ trans('Pickup date') }}</Label>
            <Input
                id="pickup-date"
                name="pickup_date"
                v-model="pickupDate"
                type="date"
                :aria-invalid="invalid"
                :aria-describedby="invalid ? 'cycle-errors' : undefined"
                required
                autofocus
                @keydown.enter.prevent
            />
        </div>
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
