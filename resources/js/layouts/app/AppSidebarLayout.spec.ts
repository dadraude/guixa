// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import AppSidebarLayout from './AppSidebarLayout.vue';

vi.mock('@inertiajs/vue3', () => ({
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
    usePage: () => ({
        url: '/wallet',
        props: { sidebarOpen: true, roleAreas: [{ role: 'member' }] },
    }),
}));

// The account and appearance menus are leaves of the app bar; one button each keeps their place in it.
vi.mock('@/components/NavUser.vue', () => ({
    default: () => h('button', 'Account'),
}));
vi.mock('@/components/AppearanceMenu.vue', () => ({
    default: () => h('button', 'Appearance'),
}));

async function renderLayout() {
    const app = createSSRApp({
        render: () =>
            h(AppSidebarLayout, null, {
                default: () => h('button', 'Page action'),
            }),
    });
    installTranslations(app);
    const root = document.createElement('div');
    root.innerHTML = await renderToString(app);
    return root;
}

function regionOf(control: Element): string {
    if (control.matches('.material-skip-link')) return 'skip link';
    if (control.closest('[data-slot="sidebar"]')) return 'sidebar';
    if (control.closest('[data-test="material-app-bar"]')) return 'app bar';
    return control.closest('#main-content') ? 'content' : 'outside';
}

describe('signed-in shell', () => {
    it('reads the skip link, the sidebar, the app bar and the content in that order', async () => {
        const controls = [
            ...(await renderLayout()).querySelectorAll('a[href], button'),
        ];
        const regions = controls
            .map(regionOf)
            .filter((region, index, all) => region !== all[index - 1]);

        expect(regions).toEqual(['skip link', 'sidebar', 'app bar', 'content']);
        expect(controls[1]?.getAttribute('aria-label')).toBe('Guixa');
        // The member's own entry proves the sidebar rendered the account this order is read for.
        expect(
            controls
                .filter((control) => regionOf(control) === 'sidebar')
                .map((control) => control.getAttribute('href')),
        ).toContain('/wallet');
    });
});
