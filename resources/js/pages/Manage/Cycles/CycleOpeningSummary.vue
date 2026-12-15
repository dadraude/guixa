<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';

type Producer = App.Http.CycleOpeningRow['producers'][number];

defineProps<{
    pickupDate: string;
    producers: Producer[];
    isSelected: (producerId: string, productId: string) => boolean;
}>();
</script>

<template>
    <section class="space-y-3" aria-labelledby="cycle-summary-title">
        <h3 id="cycle-summary-title" class="font-semibold">
            {{ trans('Summary') }}
        </h3>
        <p class="text-sm">{{ trans('Pickup date') }}: {{ pickupDate }}</p>
        <p v-if="producers.length === 0" class="text-sm text-muted-foreground">
            {{ trans('The cycle will open with no producers.') }}
        </p>
        <ul class="space-y-2">
            <li
                v-for="producer in producers"
                :key="producer.id"
                class="text-sm"
            >
                <span class="font-medium wrap-anywhere">{{
                    producer.name
                }}</span>
                <ul class="text-muted-foreground">
                    <li
                        v-for="product in producer.products.filter(
                            (candidate) =>
                                isSelected(producer.id, candidate.id),
                        )"
                        :key="product.id"
                    >
                        {{ product.name }}
                    </li>
                </ul>
            </li>
        </ul>
    </section>
</template>
