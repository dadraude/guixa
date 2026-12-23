<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';
import Heading from '@/components/Heading.vue';
import PageTabs from '@/components/detail/PageTabs.vue';
import { useCurrentUrl } from '@/composables/useCurrentUrl';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { BreadcrumbItem } from '@/types';

const props = defineProps<{ breadcrumbs?: BreadcrumbItem[] }>();
const title = computed(() => {
    const current = props.breadcrumbs?.at(-1)?.title;
    return current ? trans(current) : trans('Settings');
});

const { isCurrentOrParentUrl } = useCurrentUrl();
const tabs = computed(() => [
    {
        key: 'profile',
        label: trans('Profile'),
        href: editProfile.url(),
        current: isCurrentOrParentUrl(editProfile()),
    },
    {
        key: 'security',
        label: trans('Security'),
        href: editSecurity.url(),
        current: isCurrentOrParentUrl(editSecurity()),
    },
]);
</script>

<template>
    <div class="pilot-settings">
        <div class="pilot-page pilot-layout-page">
            <Heading
                :title="title"
                :description="trans('Manage your profile and account settings')"
            />
            <PageTabs :label="trans('Account settings')" :tabs="tabs">
                <template #link="{ tab, attributes }">
                    <Link :href="tab.href" v-bind="attributes">{{
                        tab.label
                    }}</Link>
                </template>
            </PageTabs>
            <div class="pilot-settings-main min-w-0 space-y-6">
                <slot />
            </div>
        </div>
    </div>
</template>
