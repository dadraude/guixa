<script setup lang="ts">
import { usePage } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import AppContent from '@/components/AppContent.vue';
import AppShell from '@/components/AppShell.vue';
import AppSidebar from '@/components/AppSidebar.vue';
import AppSidebarHeader from '@/components/AppSidebarHeader.vue';
import Breadcrumbs from '@/components/Breadcrumbs.vue';
import { Toaster } from '@/components/ui/sonner';
import { useAppNavigation } from '@/composables/useAppNavigation';
import type { BreadcrumbItem } from '@/types';
import { computed } from 'vue';
import { provideLandingIdentity } from '@/composables/usePilotTheme';
import { dashboard } from '@/routes';
import AppSectionSearch from './AppSectionSearch.vue';

type Props = {
    breadcrumbs?: BreadcrumbItem[];
};

const props = withDefaults(defineProps<Props>(), {
    breadcrumbs: () => [],
});
provideLandingIdentity();

const page = usePage();
const { areas, currentItem } = useAppNavigation();
const sectionTitle = computed(
    () =>
        currentItem.value?.title ??
        props.breadcrumbs.at(-1)?.title ??
        (page.component.startsWith('settings/') ? 'Settings' : undefined) ??
        areas.value.find((area) => page.url.startsWith(area.href))?.label ??
        'Guixa',
);
const pageBreadcrumbs = computed(() => [
    { title: trans('Dashboard'), href: dashboard() },
    ...(props.breadcrumbs.length > 0
        ? props.breadcrumbs
        : sectionTitle.value === 'Dashboard'
          ? []
          : [{ title: sectionTitle.value, href: page.url }]),
]);
</script>

<template>
    <AppShell
        variant="sidebar"
        sidebar-width="min(16rem, 42vw)"
        class="material-app-shell reference-style pilot-theme landing coop-manager-shell bg-background text-foreground"
    >
        <a class="material-skip-link" href="#main-content">
            {{ trans('Skip to content') }}
        </a>
        <AppSectionSearch>
            <div class="material-app-body">
                <AppSidebar />
                <div class="material-app-column">
                    <AppSidebarHeader :breadcrumbs="pageBreadcrumbs" />
                    <AppContent
                        variant="sidebar"
                        class="min-w-0 overflow-x-clip"
                    >
                        <div
                            id="main-content"
                            class="material-app-content"
                            tabindex="-1"
                        >
                            <div
                                class="material-page-trail reference-mobile-trail"
                            >
                                <Breadcrumbs :breadcrumbs="pageBreadcrumbs" />
                            </div>
                            <slot />
                        </div>
                    </AppContent>
                </div>
            </div>
        </AppSectionSearch>
        <Toaster />
    </AppShell>
</template>
