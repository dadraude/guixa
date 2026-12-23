// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { SidebarProvider } from '@/components/ui/sidebar';
import {
    currentNavigationItem,
    navigationSectionsFor,
} from '@/composables/useAppNavigation';
import { installTranslations } from '@/lib/i18n';
import NavMain from './NavMain.vue';

const inertia = vi.hoisted(() => ({ page: { url: '/' } }));

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h, reactive } = await import('vue');
    // Reactive because the current URL is a computed shared by every caller.
    inertia.page = reactive(inertia.page);
    return {
        usePage: () => inertia.page,
        Link: defineComponent({
            props: { href: { type: [String, Object], required: true } },
            setup:
                (props, { slots }) =>
                () =>
                    h(
                        'a',
                        {
                            href:
                                typeof props.href === 'string'
                                    ? props.href
                                    : (props.href as { url: string }).url,
                        },
                        slots.default?.(),
                    ),
        }),
    };
});

async function currentControls(url: string, roles: string[]) {
    inertia.page.url = url;
    const sections = navigationSectionsFor(roles.map((role) => ({ role })));
    const currentItem = currentNavigationItem(
        sections.flatMap((section) => section.items),
        url,
    );
    const app = createSSRApp({
        render: () =>
            h(SidebarProvider, null, () =>
                h(NavMain, { sections, currentItem }),
            ),
    });
    installTranslations(app);
    const root = document.createElement('div');
    root.innerHTML = await renderToString(app);
    return [...root.querySelectorAll('[aria-current]')].map((control) => [
        control.getAttribute('href'),
        control.getAttribute('aria-current'),
    ]);
}

describe('current navigation entry', () => {
    describe('marks the exact entry as the current page', () => {
        it.each([
            { entry: 'a section link', url: '/wallet' },
            { entry: 'a single entry', url: '/dashboard' },
        ])('$entry', async ({ url }) => {
            expect(await currentControls(url, ['member'])).toEqual([
                [url, 'page'],
            ]);
        });
    });

    describe('marks the active entry of a child page as current', () => {
        it.each([
            {
                entry: 'an order being edited',
                url: '/cycles/cycle-1/order?preview=1',
                role: 'member',
                href: '/',
            },
            {
                entry: 'producer stock history',
                url: '/producer/stock/product-1/movements',
                role: 'producer',
                href: '/producer/products',
            },
            {
                entry: 'catalogue stock history',
                url: '/catalogue/stock/product-1/movements',
                role: 'catalogue',
                href: '/catalogue/producers',
            },
            {
                entry: 'finance stock history opened by a manager',
                url: '/finance/stock/product-1/movements',
                role: 'manager',
                href: '/manage/stock',
            },
            {
                entry: 'a section link',
                url: '/manage/cycles/cycle-1',
                role: 'manager',
                href: '/manage/cycles',
            },
            {
                entry: 'an entry that also owns another path',
                url: '/finance/households/household-1/wallet',
                role: 'manager',
                href: '/manage/households',
            },
            {
                entry: 'a single entry',
                url: '/receptions/cycle-1',
                role: 'receiver',
                href: '/receptions',
            },
        ])('$entry', async ({ url, role, href }) => {
            expect(await currentControls(url, [role])).toEqual([
                [href, 'true'],
            ]);
        });
    });

    it('leaves every entry without aria-current on a page below none of them', async () => {
        expect(await currentControls('/settings/profile', ['member'])).toEqual(
            [],
        );
    });
});
