<script setup lang="ts">
import { Link, usePage } from '@inertiajs/vue3';
import { ChevronDown } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed, ref, watch } from 'vue';
import {
    SidebarGroup,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import type { NavigationGroup } from '@/composables/useAppNavigation';
import { useCurrentUrl } from '@/composables/useCurrentUrl';
import type { NavItem } from '@/types';

const props = defineProps<{
    sections: NavigationGroup[];
    currentItem?: NavItem;
}>();

const page = usePage();
const { isMobile, setOpen, setOpenMobile, state } = useSidebar();
const { isCurrentUrl } = useCurrentUrl();

const activeSectionId = computed(
    () =>
        props.sections.find((section) =>
            section.items.some((item) => item === props.currentItem),
        )?.id,
);
const openSections = ref(
    new Set(activeSectionId.value ? [activeSectionId.value] : []),
);

watch([() => page.url, activeSectionId], () => {
    if (activeSectionId.value) {
        openSections.value = new Set([
            ...openSections.value,
            activeSectionId.value,
        ]);
    }
});

function toggleSection(id: string) {
    const next = new Set(openSections.value);

    if (!isMobile.value && state.value === 'collapsed') {
        setOpen(true);
        next.add(id);
    } else if (next.has(id)) {
        next.delete(id);
    } else {
        next.add(id);
    }

    openSections.value = next;
}

// `true` marks the active entry while the page is one below it.
function ariaCurrent(item: NavItem): 'page' | 'true' | undefined {
    if (isCurrentUrl(item.href)) {
        return 'page';
    }

    return props.currentItem === item ? 'true' : undefined;
}

function isOpen(id: string): boolean {
    return openSections.value.has(id);
}
</script>

<template>
    <nav :aria-label="trans('Navigation')">
        <SidebarGroup class="px-2 py-0 group-data-[collapsible=icon]:px-0">
            <SidebarMenu
                class="gap-1 group-data-[collapsible=icon]:items-center"
            >
                <SidebarMenuItem
                    v-for="section in sections"
                    :key="section.id"
                    class="min-w-0 group-data-[collapsible=icon]:w-11"
                    data-test="navigation-section"
                    :data-section="section.title"
                    :data-active="activeSectionId === section.id"
                >
                    <template v-if="section.items.length === 1">
                        <SidebarMenuButton
                            as-child
                            class="min-h-11 group-data-[collapsible=icon]:min-h-11 group-data-[collapsible=icon]:min-w-11 group-data-[collapsible=icon]:justify-center"
                            :is-active="currentItem === section.items[0]"
                            :tooltip="trans(section.items[0].title)"
                        >
                            <Link
                                :href="section.items[0].href"
                                :aria-current="ariaCurrent(section.items[0])"
                                @success="setOpenMobile(false)"
                            >
                                <component
                                    :is="section.items[0].icon"
                                    aria-hidden="true"
                                />
                                <span
                                    class="group-data-[collapsible=icon]:sr-only"
                                >
                                    {{ trans(section.items[0].title) }}
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </template>
                    <!-- A group with several sections always has a title (only Inici's
                         single-section group has none). It shows its first section's
                         icon until T02 replaces the group button with a heading. -->
                    <template v-else>
                        <SidebarMenuButton
                            type="button"
                            class="min-h-11 group-data-[collapsible=icon]:min-h-11 group-data-[collapsible=icon]:min-w-11 group-data-[collapsible=icon]:justify-center"
                            data-test="section-trigger"
                            :is-active="activeSectionId === section.id"
                            :tooltip="trans(section.title!)"
                            :aria-expanded="isOpen(section.id)"
                            :aria-controls="`navigation-${section.id}`"
                            @click="toggleSection(section.id)"
                        >
                            <component
                                :is="section.items[0].icon"
                                aria-hidden="true"
                            />
                            <span class="group-data-[collapsible=icon]:sr-only">
                                {{ trans(section.title!) }}
                            </span>
                            <ChevronDown
                                class="ml-auto size-4 transition-transform group-data-[collapsible=icon]:hidden"
                                :class="{
                                    'rotate-180': isOpen(section.id),
                                }"
                                aria-hidden="true"
                            />
                        </SidebarMenuButton>
                        <ul
                            :id="`navigation-${section.id}`"
                            v-show="isOpen(section.id)"
                            class="material-nav-submenu mt-1 flex min-w-0 flex-col gap-1 group-data-[collapsible=icon]:hidden"
                            :aria-label="trans(section.title!)"
                        >
                            <li
                                v-for="item in section.items"
                                :key="item.title"
                                class="min-w-0"
                            >
                                <SidebarMenuButton
                                    as-child
                                    class="min-h-11 pl-4"
                                    data-test="section-link"
                                    :is-active="currentItem === item"
                                >
                                    <Link
                                        :href="item.href"
                                        :aria-current="ariaCurrent(item)"
                                        @success="setOpenMobile(false)"
                                    >
                                        <component
                                            :is="item.icon"
                                            v-if="item.icon"
                                            aria-hidden="true"
                                        />
                                        <span>{{ trans(item.title) }}</span>
                                    </Link>
                                </SidebarMenuButton>
                            </li>
                        </ul>
                    </template>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>
    </nav>
</template>
