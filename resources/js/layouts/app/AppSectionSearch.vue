<script setup lang="ts">
import { router, usePage } from '@inertiajs/vue3';
import { KeyRound, Palette, CircleUser } from '@lucide/vue';
import type { LucideIcon } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed, nextTick, ref, watch } from 'vue';
import SectionSearch from '@/components/SectionSearch.vue';
import {
    currentNavigationItem,
    useAppNavigation,
} from '@/composables/useAppNavigation';
import type { NavigationItem } from '@/composables/useAppNavigation';
import { useCurrentUrl } from '@/composables/useCurrentUrl';
import { provideSectionSearch } from '@/composables/useSectionSearch';
import { searchSections } from '@/lib/sectionSearch';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';

const page = usePage();
const { sections } = useAppNavigation();
const { isCurrentUrl } = useCurrentUrl();
const { isOpen, close, restoreFocus, recoverFocus } = provideSectionSearch();

const query = ref('');
watch(isOpen, () => (query.value = ''));

function searchable(item: NavigationItem, title: string, group?: string) {
    // One key per section; concatenated because the key is a machine value, not copy.
    const synonymsKey = 'navigation.synonyms.' + item.id;

    return { item, title, group, synonyms: trans(synonymsKey) };
}

// Built in a computed so the account pages' names follow the language, like the sections'.
const entries = computed(() => {
    const account = trans('My account');
    const accountPage = (
        id: string,
        title: string,
        icon: LucideIcon,
        href: NavigationItem['href'],
    ) => searchable({ id, title, icon, href }, title, account);

    return [
        ...sections.value.flatMap(({ title: group, items }) =>
            items.map((item) =>
                searchable(item, trans(item.title), group && trans(group)),
            ),
        ),
        accountPage('profile', trans('Profile'), CircleUser, editProfile()),
        accountPage('security', trans('Security'), KeyRound, editSecurity()),
        accountPage(
            'appearance',
            trans('Appearance'),
            Palette,
            editAppearance(),
        ),
    ];
});
const results = computed(() => {
    const current = currentNavigationItem(
        entries.value.map((entry) => entry.item),
        page.url,
    );

    return searchSections(entries.value, query.value).map((entry) => ({
        id: entry.item.id,
        name: entry.title,
        icon: entry.item.icon!,
        group: entry.group,
        isCurrent: entry.item === current,
    }));
});

function choose(id: string) {
    const { item } = entries.value.find((entry) => entry.item.id === id)!;
    const path = new URL(page.url, 'http://localhost').pathname;

    close();

    if (isCurrentUrl(item.href, path)) {
        return;
    }

    router.visit(item.href, { onFinish: () => void nextTick(recoverFocus) });
}
</script>

<template>
    <slot />
    <SectionSearch
        v-model:query="query"
        :open="isOpen"
        :results="results"
        @update:open="close"
        @choose="choose"
        @close-auto-focus="restoreFocus"
    />
</template>
