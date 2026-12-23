<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form, Head } from '@inertiajs/vue3';
import ProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ProducerProductController from '@/actions/App/Http/Controllers/Catalogue/ProducerProductController';
import StockProductController from '@/actions/App/Http/Controllers/Catalogue/StockProductController';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import StockProductFields from '@/components/StockProductFields.vue';
import { Button } from '@/components/ui/button';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});

defineProps<{ producer: App.Http.ProducerRow }>();
</script>

<template>
    <Head :title="trans('New stock product')" />

    <div class="pilot-page pilot-layout-page pilot-manager-page">
        <div class="pilot-page-header">
            <Heading
                :title="trans('New stock product')"
                :description="
                    trans('Supplying producer: :name', { name: producer.name })
                "
            />
            <TextLink
                variant="back"
                :href="ProducerProductController.index.url(producer.id)"
            >
                {{ trans('Back to products') }}
            </TextLink>
        </div>

        <Form
            v-bind="StockProductController.store.form(producer.id)"
            class="pilot-layout-panel pilot-editor"
            v-slot="{ errors, processing }"
        >
            <StockProductFields :errors="errors" />

            <Button
                type="submit"
                :disabled="processing"
                data-test="save-stock-product"
            >
                {{ trans('Create') }}
            </Button>
        </Form>
    </div>
</template>
