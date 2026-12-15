<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Badge } from '@/components/ui/badge';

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
        <p class="text-sm" data-test="summary-date">
            {{ trans('Pickup date') }}: {{ pickupDate }}
        </p>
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
                            <Badge v-if="!product.active" variant="outline">{{
                                trans('Inactive in the catalogue')
                            }}</Badge>
                        </li>
                    </template>
                </ul>
            </li>
        </ul>
    </section>
</template>
