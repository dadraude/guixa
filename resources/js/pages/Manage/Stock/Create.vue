<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form, Head, Link } from '@inertiajs/vue3';
import { nextTick, useTemplateRef } from 'vue';
import ProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ProducerProductController from '@/actions/App/Http/Controllers/Catalogue/ProducerProductController';
import StockProductController from '@/actions/App/Http/Controllers/Catalogue/StockProductController';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import StockProductFields from '@/components/StockProductFields.vue';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});

defineProps<{ producer: App.Http.ProducerRow }>();

const page = useTemplateRef<HTMLElement>('page');

async function focusFirstInvalid() {
    // The errors are set before the fields render their invalid state.
    await nextTick();
    page.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
</script>

<template>
    <Head :title="trans('New stock product')" />

    <div ref="page" class="pilot-page pilot-layout-page pilot-manager-page">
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
            class="pilot-layout-panel signed-in-form signed-in-stock"
            v-slot="{ errors, processing }"
            @error="focusFirstInvalid"
        >
            <Heading
                class="col-span-full"
                variant="small"
                :title="trans('Product details')"
            />

            <StockProductFields :errors="errors" containers-before-variable />

            <div class="signed-in-stock-actions">
                <Button as-child variant="outline">
                    <Link
                        :href="ProducerProductController.index.url(producer.id)"
                        data-test="cancel-stock-product"
                    >
                        {{ trans('Cancel') }}
                    </Link>
                </Button>
                <Button
                    type="submit"
                    :disabled="processing"
                    data-test="save-stock-product"
                >
                    <Spinner
                        v-if="processing"
                        class="motion-reduce:animate-none"
                    />
                    {{ trans('Create') }}
                </Button>
            </div>
        </Form>
    </div>
</template>
