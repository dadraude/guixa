<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import Heading from '@/components/Heading.vue';
import { edit } from '@/routes/appearance';

defineOptions({
    layout: {
        breadcrumbs: [
            {
                title: 'Appearance settings',
                href: edit(),
            },
        ],
    },
});
</script>

<template>
    <Head :title="trans('Appearance settings')" />

    <div class="pilot-panel space-y-6 p-4 sm:p-6">
        <Heading variant="small" :title="trans('Theme')" />
        <p class="text-sm text-muted-foreground">
            {{ trans('Select the theme from the top-right menu.') }}
        </p>
    </div>
</template>
