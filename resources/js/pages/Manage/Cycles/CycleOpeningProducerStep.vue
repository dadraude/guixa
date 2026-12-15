<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { useTemplateRef } from 'vue';
import CycleProductPicker from '@/components/manager/CycleProductPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Producer = App.Http.CycleOpeningRow['producers'][number];

defineProps<{
    producer: Producer;
    visibleProducts: Producer['products'];
    isSelected: (productId: string) => boolean;
}>();
const search = defineModel<string>('search', { default: '' });
const emit = defineEmits<{
    toggle: [productId: string, selected: boolean];
    selectAll: [];
    selectNone: [];
}>();
const heading = useTemplateRef('heading');
defineExpose({ focusHeading: () => heading.value?.focus() });
</script>

<template>
    <section class="space-y-2" aria-labelledby="cycle-producer-title">
        <h3
            id="cycle-producer-title"
            ref="heading"
            tabindex="-1"
            class="font-semibold wrap-anywhere outline-none"
        >
            {{ producer.name }}
        </h3>
        <p
            v-if="producer.products.length === 0"
            class="text-sm text-muted-foreground"
        >
            {{ trans('This producer has no weekly products.') }}
        </p>
        <div v-if="producer.products.length > 0" class="space-y-2">
            <Label for="cycle-product-search">{{
                trans('Search products')
            }}</Label>
            <Input
                id="cycle-product-search"
                v-model="search"
                type="search"
                :placeholder="trans('Search by name or id')"
                class="min-h-11"
            />
            <div class="flex flex-wrap gap-2">
                <Button
                    type="button"
                    variant="outline"
                    class="h-auto min-h-11 max-w-full whitespace-normal"
                    data-test="select-all-products"
                    @click="emit('selectAll')"
                    >{{ trans('Select all') }}</Button
                >
                <Button
                    type="button"
                    variant="outline"
                    class="h-auto min-h-11 max-w-full whitespace-normal"
                    data-test="select-no-products"
                    @click="emit('selectNone')"
                    >{{ trans('Select none') }}</Button
                >
            </div>
        </div>
        <div role="status" data-test="products-search-status">
            <p
                v-if="
                    producer.products.length > 0 && visibleProducts.length === 0
                "
                class="text-sm text-muted-foreground"
                data-test="no-products-match"
            >
                {{ trans('No products match the search.') }}
            </p>
        </div>
        <CycleProductPicker
            v-if="visibleProducts.length > 0"
            :products="visibleProducts"
            :is-selected="isSelected"
            @toggle="
                (productId, selected) => emit('toggle', productId, selected)
            "
        />
    </section>
</template>
