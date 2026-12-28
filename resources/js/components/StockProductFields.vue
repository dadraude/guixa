<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';
import FormInput from '@/components/FormInput.vue';
import InputError from '@/components/InputError.vue';
import { Label } from '@/components/ui/label';

const props = defineProps<{
    product?: Pick<
        App.Http.StockProductRow,
        'name' | 'unit' | 'price' | 'variable' | 'containersPerUnit'
    >;
    errors: Partial<Record<string, string>>;
    lockStockUnit?: boolean;
    containersBeforeVariable?: boolean;
}>();

// Stock creation follows R40; every other form keeps the checkbox first.
const closingFields = computed(() =>
    props.containersBeforeVariable
        ? (['containers', 'variable'] as const)
        : (['variable', 'containers'] as const),
);
</script>

<template>
    <InputError v-if="errors.domain" role="alert" :message="errors.domain" />

    <div class="col-span-full">
        <FormInput
            id="name"
            name="name"
            :default-value="product?.name"
            required
            :placeholder="trans('Honey')"
            :label="trans('Name')"
            :error="errors.name"
        />
    </div>

    <FormInput
        id="unit"
        name="unit"
        :default-value="product?.unit"
        required
        :readonly="lockStockUnit"
        :described-by="lockStockUnit ? 'stock-unit-lock-hint' : undefined"
        :placeholder="trans('jar, kg, bottle')"
        :label="trans('Unit')"
        :error="errors.unit"
    >
        <p
            v-if="lockStockUnit"
            id="stock-unit-lock-hint"
            class="text-sm text-muted-foreground"
        >
            {{ trans('Unit and variable quantity are fixed after stock use.') }}
        </p>
    </FormInput>

    <FormInput
        id="price"
        name="price"
        inputmode="decimal"
        :default-value="product?.price"
        required
        placeholder="6.50"
        :label="trans('Price per unit (EUR)')"
        :error="errors.price"
    />

    <template v-for="field in closingFields" :key="field">
        <FormInput
            v-if="field === 'containers'"
            id="containers_per_unit"
            name="containers_per_unit"
            inputmode="decimal"
            :default-value="product?.containersPerUnit ?? ''"
            placeholder="2"
            :label="trans('Containers per unit (optional)')"
            :error="errors.containers_per_unit"
        />

        <div v-else class="pilot-editor-check flex items-center gap-2">
            <input
                type="hidden"
                name="variable"
                :value="lockStockUnit && product?.variable ? '1' : '0'"
            />
            <input
                id="variable"
                data-slot="checkbox"
                type="checkbox"
                name="variable"
                value="1"
                :checked="product?.variable ?? false"
                :disabled="lockStockUnit"
                :aria-describedby="
                    lockStockUnit ? 'stock-unit-lock-hint' : undefined
                "
            />
            <Label for="variable">{{
                trans('Sold by variable quantity (weight or volume)')
            }}</Label>
        </div>
    </template>
</template>
