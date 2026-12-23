// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { usePage } from '@inertiajs/vue3';
import AppLayout from '@/layouts/AppLayout.vue';
import { installTranslations } from '@/lib/i18n';

vi.mock('@inertiajs/vue3', async () => {
    const { reactive } = await import('vue');
    const page = reactive({
        component: 'Dashboard',
        url: '/dashboard',
        props: { sidebarOpen: true, roleAreas: [] },
    });
    return { usePage: () => page, Link: 'a' };
});

describe('signed-in page identity', () => {
    it('keeps the same shell and content column when switching areas', async () => {
        const page = usePage();
        const wrapper = mount(AppLayout, {
            global: {
                plugins: [installTranslations],
                stubs: {
                    AppSidebar: true,
                    AppSidebarHeader: true,
                    Toaster: true,
                },
            },
        });
        const shell = wrapper.get('.material-app-shell');
        const content = wrapper.get('#main-content').element;
        expect(shell.classes()).toContain('coop-manager-shell');
        const classes = shell.classes();

        for (const component of [
            'Orders/Index',
            'Producer/Products/Index',
            'Catalogue/Producers/Index',
            'Manage/Stock/Index',
            'Finance/Baskets/Index',
            'Finance/Baskets/Create',
            'Finance/Baskets/Show',
            'Receptions/Index',
            'Wallet/Statement',
            'settings/Profile',
        ]) {
            page.component = component;
            await nextTick();
            expect(
                wrapper.get('.material-app-shell').classes(),
                component,
            ).toEqual(classes);
            expect(wrapper.get('#main-content').element).toBe(content);
        }
        wrapper.unmount();
    });
});
