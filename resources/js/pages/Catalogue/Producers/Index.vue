<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import ProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ProducerDirectory from './ProducerDirectory.vue';
import Heading from '@/components/Heading.vue';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});

defineProps<{
    producers: App.Http.ProducerRow[];
}>();
</script>

<template>
    <Head :title="trans('Producers')" />

    <div
        class="pilot-page pilot-layout-page pilot-manager-page pilot-title-compact"
    >
        <Heading
            :title="trans('Producers')"
            :description="trans('Choose a producer to administer its products')"
        />

        <ProducerDirectory :producers="producers" />
    </div>
</template>
