<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form, Head } from '@inertiajs/vue3';
import ProductController from '@/actions/App/Http/Controllers/Producer/ProductController';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import WeeklyProductFields from '@/components/WeeklyProductFields.vue';

defineOptions({
    layout: {
        breadcrumbs: [
            { title: 'Products', href: ProductController.index() },
            { title: 'New product', href: ProductController.create() },
        ],
    },
});
</script>

<template>
    <Head :title="trans('New product')" />

    <div class="pilot-layout-page pilot-t44-page">
        <div class="pilot-page-header">
            <Heading :title="trans('New product')" />
            <TextLink variant="back" :href="ProductController.index.url()">
                {{ trans('Back to products') }}
            </TextLink>
        </div>

        <Form
            v-bind="ProductController.store.form()"
            class="pilot-layout-panel pilot-editor"
            v-slot="{ errors, processing }"
        >
            <WeeklyProductFields
                :errors="errors"
                :processing="processing"
                :submit-label="trans('Create')"
            />
        </Form>
    </div>
</template>
