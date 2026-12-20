<script setup lang="ts">
import { Form } from '@inertiajs/vue3';
import { computed, nextTick } from 'vue';
import StockProductController from '@/actions/App/Http/Controllers/Catalogue/StockProductController';
import WeeklyProductController from '@/actions/App/Http/Controllers/Catalogue/WeeklyProductController';
import ActiveSwitch from '@/components/ActiveSwitch.vue';
import InputError from '@/components/InputError.vue';
import { focusCatalogueSearch } from '@/lib/catalogueFilters';

const props = defineProps<{
    producerId: string;
    product: App.Http.ProducerRow['products'][number];
}>();

let trigger: HTMLInputElement | null = null;
function rememberFocus() {
    const element = document.activeElement;
    trigger =
        element instanceof HTMLInputElement && element.type === 'checkbox'
            ? element
            : null;
}

async function restoreFocus() {
    // Saving disables the checkbox. A status filter can also remove its row.
    await nextTick();
    if (!trigger || document.activeElement !== document.body) return;
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
    else focusCatalogueSearch();
}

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
    <Form
        v-bind="action"
        v-slot="{ errors, processing }"
        :options="{ preserveScroll: true }"
        class="pilot-status-switch-form"
        @before="rememberFocus"
        @finish="restoreFocus"
    >
        <ActiveSwitch
            :id="product.id"
            :active="product.active"
            :name="product.name"
            :processing="processing"
        />
        <InputError
            v-if="errors.domain"
            :message="errors.domain"
            role="alert"
        />
    </Form>
</template>
