<script setup lang="ts">
export type PageTab = {
    key: string;
    label: string;
    href: string;
    current?: boolean;
};

defineProps<{ label: string; tabs: PageTab[] }>();

const attributes = (tab: PageTab) => ({
    class: 'detail-tab',
    'aria-current': tab.current ? ('page' as const) : undefined,
});
</script>

<template>
    <nav class="detail-tabs" :aria-label="label">
        <template v-for="tab in tabs" :key="tab.key">
            <!-- A9: components never import Inertia, so a page that wants client-side navigation fills `link`. -->
            <slot name="link" :tab="tab" :attributes="attributes(tab)">
                <a :href="tab.href" v-bind="attributes(tab)">{{ tab.label }}</a>
            </slot>
        </template>
    </nav>
</template>
