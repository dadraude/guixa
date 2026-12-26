<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ChevronDown } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed, onMounted, useTemplateRef } from 'vue';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
    useSidebar,
} from '@/components/ui/sidebar';
import { useAdministrationGroup } from '@/composables/useAdministrationGroup';
import type { NavigationGroup } from '@/composables/useAppNavigation';
import { useCurrentUrl } from '@/composables/useCurrentUrl';
import type { NavItem } from '@/types';

const props = defineProps<{
    sections: NavigationGroup[];
    currentItem?: NavItem;
}>();

const { isMobile, setOpenMobile, state } = useSidebar();
const { isCurrentUrl } = useCurrentUrl();
const isNarrow = computed(() => !isMobile.value && state.value === 'collapsed');

// Titles must not read as one more link: smaller, spaced capitals.
const titleStyle =
    'text-xs font-bold tracking-wider text-sidebar-foreground uppercase';

// The one collapsible group is Administration.
const isInAdministration = computed(() =>
    props.sections.some(
        (group) => group.collapsible && group.items.some(isCurrent),
    ),
);
const { isOpen, toggle } = useAdministrationGroup(
    () => props.sections.flatMap((group) => group.items).find(isCurrent)?.id,
    () => isInAdministration.value,
);
// A closed group hides its current section, so its title carries the mark.
const isTitleMarked = computed(() => !isOpen.value && isInAdministration.value);

function isCurrent(item: NavItem): boolean {
    return props.currentItem === item;
}

// `true` marks the active entry while the page is one below it.
function ariaCurrent(item: NavItem): 'page' | 'true' | undefined {
    if (isCurrentUrl(item.href)) {
        return 'page';
    }

    return isCurrent(item) ? 'true' : undefined;
}

// A tooltip closes when its trigger scrolls, and the browser reports the scroll that brings a focused name into view
// one frame after the focus. Keyboard focus therefore reaches the tooltip only once that report has passed.
let delayedFocus: Event | undefined;
function focusAfterScroll(event: FocusEvent) {
    const link = event.target as HTMLElement;

    // A pointer focus stays with the tooltip, which ignores it: delayed, it would open after the press.
    if (event === delayedFocus || !link.matches(':focus-visible')) {
        return;
    }

    event.stopPropagation();
    requestAnimationFrame(() =>
        setTimeout(() => {
            if (document.activeElement === link) {
                delayedFocus = new FocusEvent('focus');
                link.dispatchEvent(delayedFocus);
            }
        }),
    );
}

// Only the menu scrolls: `scrollIntoView` would move the page too.
const nav = useTemplateRef<HTMLElement>('nav');
onMounted(() => {
    const current = nav.value?.querySelector('[aria-current]');
    const list = current?.closest('[data-slot="sidebar-content"]');

    if (!current || !list) {
        return;
    }

    const view = list.getBoundingClientRect();
    const box = current.getBoundingClientRect();

    if (box.top < view.top) {
        list.scrollTop -= view.top - box.top;
    } else if (box.bottom > view.bottom) {
        list.scrollTop += box.bottom - view.bottom;
    }
});
</script>

<template>
    <nav
        ref="nav"
        :aria-label="trans('Navigation')"
        class="flex flex-col gap-2"
        @focus.capture="focusAfterScroll"
    >
        <SidebarGroup
            v-for="(group, index) in sections"
            :key="group.id"
            class="gap-1 px-2 py-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0"
            data-test="navigation-section"
            :data-section="group.title"
        >
            <SidebarSeparator v-if="index > 0" class="mb-1" />
            <template v-if="group.title">
                <span
                    v-if="isNarrow"
                    :id="`navigation-title-${group.id}`"
                    class="sr-only"
                >
                    {{ trans(group.title) }}
                </span>
                <SidebarMenuButton
                    v-else-if="group.collapsible"
                    :id="`navigation-title-${group.id}`"
                    type="button"
                    class="min-h-11"
                    :class="titleStyle"
                    data-test="section-trigger"
                    :is-active="isTitleMarked"
                    :aria-current="isTitleMarked ? 'true' : undefined"
                    :aria-expanded="isOpen"
                    :aria-controls="`navigation-${group.id}`"
                    @click="toggle"
                >
                    <span>{{ trans(group.title) }}</span>
                    <ChevronDown
                        class="ml-auto size-4 transition-transform"
                        :class="{ 'rotate-180': isOpen }"
                        aria-hidden="true"
                    />
                </SidebarMenuButton>
                <SidebarGroupLabel
                    v-else
                    :id="`navigation-title-${group.id}`"
                    as="div"
                    class="h-auto min-h-8 py-1"
                    :class="titleStyle"
                >
                    {{ trans(group.title) }}
                </SidebarGroupLabel>
            </template>
            <SidebarMenu
                v-show="isNarrow || !group.collapsible || isOpen"
                :id="`navigation-${group.id}`"
                class="gap-1 group-data-[collapsible=icon]:items-center"
                :aria-labelledby="
                    group.title ? `navigation-title-${group.id}` : undefined
                "
            >
                <SidebarMenuItem
                    v-for="item in group.items"
                    :key="item.id"
                    class="min-w-0 group-data-[collapsible=icon]:w-11"
                >
                    <SidebarMenuButton
                        as-child
                        class="min-h-11 group-data-[collapsible=icon]:min-h-11 group-data-[collapsible=icon]:min-w-11 group-data-[collapsible=icon]:justify-center"
                        data-test="section-link"
                        :is-active="isCurrent(item)"
                        :tooltip="trans(item.title)"
                    >
                        <Link
                            :href="item.href"
                            :aria-current="ariaCurrent(item)"
                            @success="setOpenMobile(false)"
                        >
                            <component :is="item.icon" aria-hidden="true" />
                            <span :class="{ 'sr-only': isNarrow }">
                                {{ trans(item.title) }}
                            </span>
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>
    </nav>
</template>
