<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Badge } from '@/components/ui/badge';

type Product =
    App.Http.CycleOpeningRow['producers'][number]['products'][number];

defineProps<{
    products: Product[];
    isSelected: (productId: string) => boolean;
}>();
const emit = defineEmits<{ toggle: [productId: string, selected: boolean] }>();
</script>

<template>
    <div class="rounded-lg border bg-card">
        <label
            v-for="product in products"
            :key="product.id"
            class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 border-t px-4 py-2 text-sm first:border-t-0"
        >
            <input
                type="checkbox"
                class="shrink-0 accent-primary"
                :data-test="'product-' + product.id"
                :checked="isSelected(product.id)"
                @change="
                    emit(
                        'toggle',
                        product.id,
                        ($event.target as HTMLInputElement).checked,
                    )
                "
            />
            <span
                class="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2 gap-y-1 wrap-anywhere"
            >
                <span>
                    {{ product.name }}
                    <span class="text-muted-foreground">
                        · {{ product.unit }}</span
                    >
                </span>
                <span class="flex flex-wrap gap-1">
                    <Badge
                        v-if="product.new"
                        variant="secondary"
                        class="max-w-full whitespace-normal"
                        >{{ trans('New') }}</Badge
                    >
                    <Badge
                        v-if="!product.active"
                        variant="outline"
                        class="max-w-full whitespace-normal"
                        >{{ trans('Inactive in the catalogue') }}</Badge
                    >
                </span>
            </span>
        </label>
    </div>
</template>
