<script setup lang="ts">
import { Form, Head } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import ProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ProducerProductController from '@/actions/App/Http/Controllers/Catalogue/ProducerProductController';
import WeeklyProductController from '@/actions/App/Http/Controllers/Catalogue/WeeklyProductController';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import WeeklyProductFields from '@/components/WeeklyProductFields.vue';

const props = defineProps<{
    producer: { id: string; name: string };
}>();

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});
</script>

<template>
    <Head :title="trans('New product')" />

    <div class="pilot-layout-page pilot-t44-page">
        <div class="pilot-page-header">
            <Heading
                :title="trans('New product')"
                :description="
                    trans('Weekly product of :name', {
                        name: props.producer.name,
                    })
                "
            />
            <TextLink
                variant="back"
                :href="ProducerProductController.index.url(props.producer.id)"
            >
                {{ trans('Back to products') }}
            </TextLink>
        </div>

        <Form
            v-bind="WeeklyProductController.store.form(props.producer.id)"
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
