// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h } from 'vue';
import {
    DropdownMenu,
    DropdownMenuContent,
} from '@/components/ui/dropdown-menu';
import type { User } from '@/types';
import UserMenuContent from './UserMenuContent.vue';

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        Link: defineComponent({
            props: ['href'],
            setup:
                (props, { slots }) =>
                () =>
                    h('a', { href: props.href.url }, slots.default?.()),
        }),
        router: {},
        usePage: () => ({ props: {} }),
    };
});
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

describe('account menu', () => {
    it('offers the news above the settings (007 S2)', async () => {
        const user = {
            name: 'Marta Puig',
            email: 'marta@example.test',
        } as User;
        const Menu = defineComponent({
            render: () =>
                h(DropdownMenu, { open: true }, () =>
                    h(DropdownMenuContent, () => h(UserMenuContent, { user })),
                ),
        });
        const wrapper = mount(Menu, { attachTo: document.body });
        await vi.waitFor(() =>
            expect(document.querySelector('[role="menu"]')).not.toBeNull(),
        );

        const entries = [...document.querySelectorAll('[role="menu"] a')];
        expect(entries.map((entry) => entry.textContent?.trim())).toEqual([
            'News',
            'Settings',
            'Log out',
        ]);
        expect(entries[0].getAttribute('href')).toBe('/news');
        wrapper.unmount();
    });
});
