<script setup lang="ts">
import { Search } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useSectionSearch } from '@/composables/useSectionSearch';

const { isMobile, state } = useSidebar();
const { open, shortcutLabel } = useSectionSearch();
const isNarrow = computed(() => !isMobile.value && state.value === 'collapsed');

// Focus given back after a press would open the narrow control's tooltip, which covers the page until blur (R5).
function keepTooltipForVisibleFocus(event: FocusEvent) {
    if (!(event.target as HTMLElement).matches(':focus-visible')) {
        event.stopPropagation();
    }
}
</script>

<template>
    <SidebarMenu
        class="px-2 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0"
        @focus.capture="keepTooltipForVisibleFocus"
    >
        <SidebarMenuItem class="group-data-[collapsible=icon]:w-11">
            <SidebarMenuButton
                type="button"
                class="min-h-11 group-data-[collapsible=icon]:min-h-11 group-data-[collapsible=icon]:min-w-11 group-data-[collapsible=icon]:justify-center"
                data-test="section-search"
                aria-haspopup="dialog"
                :tooltip="trans('Search sections')"
                @click="open($event.currentTarget as HTMLElement)"
            >
                <Search aria-hidden="true" />
                <span :class="{ 'sr-only': isNarrow }">
                    {{ trans('Search sections') }}
                </span>
                <kbd v-if="!isNarrow && !isMobile" class="ml-auto text-xs">
                    {{ shortcutLabel }}
                </kbd>
            </SidebarMenuButton>
        </SidebarMenuItem>
    </SidebarMenu>
</template>
