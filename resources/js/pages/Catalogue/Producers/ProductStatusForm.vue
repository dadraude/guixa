<script setup lang="ts">
import { computed } from 'vue';
import StockProductController from '@/actions/App/Http/Controllers/Catalogue/StockProductController';
import WeeklyProductController from '@/actions/App/Http/Controllers/Catalogue/WeeklyProductController';
import ActiveSwitch from '@/components/ActiveSwitch.vue';
import InputError from '@/components/InputError.vue';
import type { useProductStatusChanges } from '@/composables/useProductStatusChanges';

const props = defineProps<{
    producerId: string;
    product: App.Http.ProducerRow['products'][number];
    changes: ReturnType<typeof useProductStatusChanges>;
}>();

const action = computed(() => {
    const { product, producerId: producer } = props;
    if (product.stock) {
        const params = { producer, stockProduct: product.id };
        return product.active
            ? StockProductController.destroy.form(params)
            : StockProductController.reactivate.form(params);
    }

    const params = { producer, product: product.id };
    return product.active
        ? WeeklyProductController.destroy.form(params)
        : WeeklyProductController.reactivate.form(params);
});
</script>

<template>
    <form
        v-bind="action"
        :aria-busy="changes.pending.has(product.id)"
        class="pilot-status-switch-form"
        @submit.prevent="changes.submit(product.id, action.action)"
    >
        <ActiveSwitch
            :id="product.id"
            :active="product.active"
            :name="product.name"
            :processing="changes.pending.has(product.id)"
        />
        <InputError
            v-if="changes.errors.has(product.id)"
            :message="changes.errors.get(product.id)"
            role="alert"
        />
    </form>
</template>
