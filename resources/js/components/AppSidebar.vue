<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import AppLogoIcon from '@/components/AppLogoIcon.vue';
import NavMain from '@/components/NavMain.vue';
import SectionSearchTrigger from '@/components/SectionSearchTrigger.vue';
import { useAppNavigation } from '@/composables/useAppNavigation';
import { Sidebar, SidebarContent, useSidebar } from '@/components/ui/sidebar';
import { dashboard } from '@/routes';

const { sections, currentItem } = useAppNavigation();
const { setOpenMobile } = useSidebar();
</script>

<template>
    <Sidebar collapsible="icon" variant="sidebar" class="material-nav-drawer">
        <Link
            :href="dashboard()"
            class="reference-sidebar-brand"
            aria-label="Guixa"
            @success="setOpenMobile(false)"
        >
            <span class="reference-sidebar-brand-mark" aria-hidden="true">
                <AppLogoIcon class="size-full" />
            </span>
            <span class="group-data-[collapsible=icon]:hidden">Guixa</span>
        </Link>
        <SectionSearchTrigger class="pt-4" />
        <SidebarContent class="pt-2">
            <NavMain :sections="sections" :current-item="currentItem" />
        </SidebarContent>
    </Sidebar>
    <slot />
</template>
