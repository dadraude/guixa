<script setup lang="ts">
import AppLayout from '@/layouts/app/AppSidebarLayout.vue';
import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import type { BreadcrumbItem } from '@/types';

const { breadcrumbs = [] } = defineProps<{
    breadcrumbs?: BreadcrumbItem[];
}>();
const page = usePage();
const managerTheme = computed(
    () =>
        page.component === 'Dashboard' ||
        page.component.startsWith('Receptions/') ||
        page.component.startsWith('Manage/') ||
        page.component.startsWith('Finance/Baskets/'),
);
</script>

<template>
    <AppLayout :breadcrumbs="breadcrumbs" :manager-theme="managerTheme">
        <slot />
    </AppLayout>
</template>
