<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import FormInput from '@/components/FormInput.vue';
import InputError from '@/components/InputError.vue';

defineProps<{
    item?: App.Http.ReturnItemRow;
    errors: Partial<Record<string, string>>;
}>();
</script>

<template>
    <InputError v-if="errors.domain" role="alert" :message="errors.domain" />

    <FormInput
        id="name"
        name="name"
        :default-value="item?.name"
        required
        :placeholder="trans('Glass jar')"
        :label="trans('Name')"
        :error="errors.name"
    />

    <FormInput
        id="amount"
        name="amount"
        inputmode="decimal"
        :default-value="item?.amount"
        required
        placeholder="0.50"
        :label="trans('Amount credited per unit (EUR)')"
        :error="errors.amount"
    />
</template>
