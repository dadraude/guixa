<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { computed, useTemplateRef } from 'vue';
import { Badge } from '@/components/ui/badge';
import { weekdayOptions } from '@/composables/useCycleOpening';

type Producer = App.Http.CycleOpeningRow['producers'][number];

const props = defineProps<{
    pickupDate: string;
    askWeekday: boolean;
    pickupWeekday: string;
    permanent: string | null;
    producers: Producer[];
    isSelected: (producerId: string, productId: string) => boolean;
}>();
const emit = defineEmits<{ edit: [] }>();
const heading = useTemplateRef('heading');
defineExpose({ focusHeading: () => heading.value?.focus() });

const weekdayLabel = computed(
    () =>
        weekdayOptions().find((option) => option.value === props.pickupWeekday)
            ?.label ?? '',
);
const hasChoice = (producer: Producer) =>
    producer.products.some((product) =>
        props.isSelected(producer.id, product.id),
    );
</script>

<template>
    <section class="space-y-3" aria-labelledby="cycle-summary-title">
        <h3
            id="cycle-summary-title"
            ref="heading"
            tabindex="-1"
            class="font-semibold outline-none"
        >
            {{ trans('Summary') }}
        </h3>
        <p class="text-sm" data-test="summary-date">
            {{ trans('Pickup date') }}: {{ pickupDate }}
        </p>
        <p v-if="askWeekday" class="text-sm" data-test="summary-weekday">
            {{ trans('Pickup weekday') }}: {{ weekdayLabel }} ·
            {{
                permanent === '1'
                    ? trans('Yes, for the cooperative')
                    : trans('Only for this cycle')
            }}
        </p>
        <button
            type="button"
            class="min-h-11 text-start text-sm font-medium text-primary underline underline-offset-4"
            data-test="edit-date"
            @click="emit('edit')"
        >
            {{ trans('Change the date') }}
        </button>
        <p
            v-if="producers.length === 0"
            class="text-sm text-muted-foreground"
            data-test="summary-empty"
        >
            {{ trans('The cycle will open with no producers.') }}
        </p>
        <ul class="space-y-2">
            <li
                v-for="producer in producers"
                :key="producer.id"
                class="text-sm"
                :data-test="'summary-' + producer.id"
            >
                <span class="font-medium wrap-anywhere">{{
                    producer.name
                }}</span>
                <p
                    v-if="producer.products.length === 0"
                    class="text-muted-foreground"
                >
                    {{ trans('This producer has no weekly products.') }}
                </p>
                <p
                    v-else-if="!hasChoice(producer)"
                    class="text-muted-foreground"
                >
                    {{ trans('No products selected for this cycle.') }}
                </p>
                <ul class="text-muted-foreground">
                    <template
                        v-for="product in producer.products"
                        :key="product.id"
                    >
                        <li
                            v-if="isSelected(producer.id, product.id)"
                            class="flex flex-wrap items-center gap-1"
                        >
                            {{ product.name }}
                            <Badge
                                v-if="!product.active"
                                variant="outline"
                                class="max-w-full whitespace-normal"
                                >{{ trans('Inactive in the catalogue') }}</Badge
                            >
                        </li>
                    </template>
                </ul>
            </li>
        </ul>
    </section>
</template>
