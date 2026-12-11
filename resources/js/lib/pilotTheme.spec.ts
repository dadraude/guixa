// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { usePage } from '@inertiajs/vue3';
import AppLayout from '@/layouts/AppLayout.vue';

vi.mock('@inertiajs/vue3', async () => {
    const { reactive } = await import('vue');
    const page = reactive({ component: 'Orders/Index' });
    return { usePage: () => page };
});

vi.mock('@/layouts/app/AppSidebarLayout.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: { managerTheme: Boolean },
            setup(props) {
                return () =>
                    h('div', { 'data-manager': String(props.managerTheme) });
            },
        }),
    };
});

describe('manager shell selection', () => {
    it('uses the Manager shell on every independent basket page and not on the wallet', async () => {
        const page = usePage();
        const wrapper = mount(AppLayout);
        for (const component of [
            'Finance/Baskets/Index',
            'Finance/Baskets/Create',
            'Finance/Baskets/Show',
        ]) {
            page.component = component;
            await nextTick();
            expect(
                wrapper.get('[data-manager]').attributes('data-manager'),
            ).toBe('true');
        }
        page.component = 'Wallet/Statement';
        await nextTick();
        expect(wrapper.get('[data-manager]').attributes('data-manager')).toBe(
            'false',
        );
        wrapper.unmount();
    });
});
