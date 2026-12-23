<script setup lang="ts">
import { Form, Head, router } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { shallowRef } from 'vue';
import ProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ProducerProductController from '@/actions/App/Http/Controllers/Catalogue/ProducerProductController';
import WeeklyProductController from '@/actions/App/Http/Controllers/Catalogue/WeeklyProductController';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import InputError from '@/components/InputError.vue';
import ProductAdministrationActions from '@/components/ProductAdministrationActions.vue';
import WeeklyProductFields from '@/components/WeeklyProductFields.vue';

const props = defineProps<{
    producer: { id: string; name: string };
    product: App.Http.ProductRow;
    used: boolean;
    canDelete: boolean;
}>();

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});

const actionError = shallowRef('');
const actionProcessing = shallowRef(false);

function deleteUnused() {
    router.delete(
        WeeklyProductController.deleteUnused.url({
            producer: props.producer.id,
            product: props.product.id,
        }),
        {
            onStart: () => {
                actionProcessing.value = true;
                actionError.value = '';
            },
            onFinish: () => {
                actionProcessing.value = false;
            },
            onError: (errors) => {
                actionError.value =
                    errors.domain ?? trans('Could not delete the product.');
            },
        },
    );
}
</script>

<template>
    <Head :title="trans('Edit product')" />

    <div class="pilot-layout-page pilot-t44-page">
        <div class="pilot-page-header">
            <Heading
                :title="trans('Edit :name', { name: product.name })"
                :description="
                    trans('Weekly product of :name', { name: producer.name })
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
            v-bind="
                WeeklyProductController.update.form({
                    producer: producer.id,
                    product: product.id,
                })
            "
            class="pilot-layout-panel pilot-editor"
            v-slot="{ errors, processing }"
        >
            <WeeklyProductFields
                :product="product"
                :errors="errors"
                :processing="processing"
                :submit-label="trans('Save')"
            />
        </Form>
        <div v-if="canDelete" class="pilot-layout-panel">
            <InputError :message="actionError" role="alert" />
            <ProductAdministrationActions
                :name="product.name"
                :stock="false"
                :used="used"
                :can-delete="true"
                :processing="actionProcessing"
                @delete="deleteUnused"
            />
        </div>
    </div>
</template>
