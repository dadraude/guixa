<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form, Head } from '@inertiajs/vue3';
import ReturnItemController from '@/actions/App/Http/Controllers/Catalogue/ReturnItemController';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import ReturnItemFields from '@/components/ReturnItemFields.vue';
import { Button } from '@/components/ui/button';

defineOptions({
    layout: {
        breadcrumbs: [
            { title: 'Return items', href: ReturnItemController.index() },
            { title: 'New return item', href: ReturnItemController.create() },
        ],
    },
});
</script>

<template>
    <Head :title="trans('New return item')" />

    <div class="pilot-page pilot-layout-page pilot-manager-page">
        <div class="pilot-page-header">
            <Heading :title="trans('New return item')" />
            <TextLink variant="back" :href="ReturnItemController.index.url()">
                {{ trans('Back to return items') }}
            </TextLink>
        </div>

        <Form
            v-bind="ReturnItemController.store.form()"
            class="pilot-layout-panel pilot-editor"
            v-slot="{ errors, processing }"
        >
            <ReturnItemFields :errors="errors" />

            <Button
                type="submit"
                :disabled="processing"
                data-test="save-return-item"
            >
                {{ trans('Create') }}
            </Button>
        </Form>
    </div>
</template>
