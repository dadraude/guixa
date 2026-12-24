// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import AppSidebarLayout from './AppSidebarLayout.vue';

const inertia = vi.hoisted(() => ({
    url: '/wallet',
    roles: ['member'],
    sidebarOpen: true,
}));

vi.mock('@inertiajs/vue3', () => ({
    Link: defineComponent({
        name: 'InertiaLink',
        emits: ['success'],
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
        url: inertia.url,
        props: {
            sidebarOpen: inertia.sidebarOpen,
            roleAreas: inertia.roles.map((role) => ({ role })),
        },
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

const drawer = '[data-mobile="true"][data-sidebar="sidebar"]';

// A phone-sized window with the menu sheet open.
async function openMobileMenu() {
    vi.stubGlobal('matchMedia', () => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    const wrapper = mount(AppSidebarLayout, {
        attachTo: document.body,
        global: { plugins: [installTranslations] },
    });
    await flushPromises();
    const toggle = wrapper.get('button[data-sidebar="trigger"]');
    await toggle.trigger('click');
    await flushPromises();
    expect(toggle.attributes('aria-expanded')).toBe('true');
    return { wrapper, toggle };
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

    it.each([
        ['brand', '.reference-sidebar-brand'],
        ['direct link', 'nav a[href="/dashboard"]'],
        ['section link', 'nav a[href="/baskets"]'],
    ])(
        'dismisses the mobile menu after a successful visit via the %s',
        async (_, selector) => {
            const { wrapper, toggle } = await openMobileMenu();
            try {
                const link = wrapper
                    .findAllComponents({ name: 'InertiaLink' })
                    .find(
                        (item) =>
                            item.element.matches(selector) &&
                            item.element.closest(drawer),
                    );
                expect(link).toBeDefined();
                link!.vm.$emit('success');
                await flushPromises();
                expect(document.querySelector(drawer)).toBeNull();
                expect(toggle.attributes('aria-expanded')).toBe('false');
            } finally {
                wrapper.unmount();
                vi.unstubAllGlobals();
            }
        },
    );

    it('shows Cycles in the mobile menu without opening a group or adding tooltips, and closes after the visit (S7, R7)', async () => {
        // The narrow choice made on a wide screen does not reach the phone's menu.
        Object.assign(inertia, {
            url: '/dashboard',
            roles: ['manager'],
            sidebarOpen: false,
        });
        const { wrapper, toggle } = await openMobileMenu();
        try {
            const cycles = wrapper
                .findAllComponents({ name: 'InertiaLink' })
                .find((item) =>
                    item.element.matches(`${drawer} a[href="/manage/cycles"]`),
                )!;
            expect(cycles.element.closest('ul')!.style.display).toBe('');
            expect(cycles.get('span').classes()).not.toContain('sr-only');
            await cycles.trigger('focus');
            await flushPromises();
            expect(document.querySelector('[role="tooltip"]')).toBeNull();

            cycles.vm.$emit('success');
            await flushPromises();
            expect(document.querySelector(drawer)).toBeNull();
            expect(toggle.attributes('aria-expanded')).toBe('false');
        } finally {
            wrapper.unmount();
            vi.unstubAllGlobals();
            Object.assign(inertia, {
                url: '/wallet',
                roles: ['member'],
                sidebarOpen: true,
            });
        }
    });
});
