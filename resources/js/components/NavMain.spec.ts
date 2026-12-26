// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { createSSRApp, defineComponent, h, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { SidebarProvider } from '@/components/ui/sidebar';
import {
    currentNavigationItem,
    navigationGroupsFor,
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
    const sections = navigationGroupsFor(roles.map((role) => ({ role })));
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
    it('marks the exact entry as the current page', async () => {
        expect(await currentControls('/wallet', ['member'])).toEqual([
            ['/wallet', 'page'],
        ]);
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

// A fresh module registry is what a page reload gives the menu.
async function loadMenu(roles: string[], { narrow = false } = {}) {
    const { SidebarProvider } = await import('@/components/ui/sidebar');
    const { currentNavigationItem, navigationGroupsFor } =
        await import('@/composables/useAppNavigation');
    const { installTranslations } = await import('@/lib/i18n');
    const { default: NavMain } = await import('./NavMain.vue');
    const sections = navigationGroupsFor(roles.map((role) => ({ role })));
    const items = sections.flatMap((section) => section.items);
    const Menu = defineComponent({
        render: () =>
            h(SidebarProvider, { open: !narrow }, () =>
                h('div', { 'data-slot': 'sidebar-content' }, [
                    h(NavMain, {
                        sections,
                        currentItem: currentNavigationItem(
                            items,
                            inertia.page.url,
                        ),
                    }),
                ]),
            ),
    });

    return () =>
        mount(Menu, {
            attachTo: document.body,
            global: { plugins: [installTranslations] },
        });
}

async function visit(url: string) {
    inertia.page.url = url;
    await flushPromises();
}

type Menu = ReturnType<Awaited<ReturnType<typeof loadMenu>>>;

const groups = (menu: Menu) => menu.findAll('[data-test="navigation-section"]');
const titles = (menu: Menu) =>
    groups(menu).map((group) => {
        const labelledBy = group.get('ul').attributes('aria-labelledby');
        return labelledBy ? group.get(`[id="${labelledBy}"]`).text() : null;
    });
const isShown = (element: Element) =>
    !element.closest<HTMLElement>('ul')!.style.display;
const shownLinks = (menu: Menu) =>
    menu
        .findAll('a')
        .filter((link) => isShown(link.element))
        .map((link) => link.attributes('href'));
const marked = (menu: Menu) =>
    menu
        .findAll('[aria-current]')
        .filter(
            (control) =>
                control.element.tagName !== 'A' || isShown(control.element),
        )
        .map((control) => control.attributes('href') ?? control.text());
const trigger = (menu: Menu) => menu.get('[data-test="section-trigger"]');
const isExpanded = (menu: Menu) => trigger(menu).attributes('aria-expanded');

const cooperative = [
    '/manage/cycles',
    '/receptions',
    '/finance/baskets',
    '/manage/households',
];
const catalogue = [
    '/manage/producers',
    '/manage/stock',
    '/catalogue/return-items',
];

describe('the menu groups', () => {
    // jsdom has none, and the tooltip measures its anchor with it.
    beforeEach(() => {
        vi.resetModules();
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('opens every titled group and keeps Administration closed, the only title with a control (S1, R1, R3)', async () => {
        inertia.page.url = '/dashboard';
        const menu = (await loadMenu(['manager']))();

        expect(shownLinks(menu)).toEqual([
            '/dashboard',
            ...cooperative,
            ...catalogue,
        ]);
        expect(titles(menu)).toEqual([
            null,
            'Cooperativa',
            'Catàleg i estoc',
            'Administració',
        ]);
        expect(menu.findAll('button')).toHaveLength(1);
        expect(isExpanded(menu)).toBe('false');
        expect(
            menu.find(`[id="${trigger(menu).attributes('aria-controls')}"]`)
                .element.tagName,
        ).toBe('UL');
        expect(marked(menu)).toEqual(['/dashboard']);
    });

    it('sets every group apart and styles its title unlike a link, in the wide menu (R1)', async () => {
        inertia.page.url = '/dashboard';
        const menu = (await loadMenu(['manager']))();

        expect(menu.findAll('[data-slot="sidebar-separator"]')).toHaveLength(3);
        for (const title of titles(menu).slice(1)) {
            const heading = menu
                .findAll('[id^="navigation-title-"]')
                .find((element) => element.text() === title);
            expect(heading?.classes()).toContain('uppercase');
        }
    });

    it('titles a group that has a single section (R1)', async () => {
        inertia.page.url = '/receptions/cycle-1';
        const menu = (await loadMenu(['receiver']))();

        expect(titles(menu)).toEqual([null, 'Cooperativa']);
        expect(shownLinks(menu)).toEqual(['/dashboard', '/receptions']);
        expect(marked(menu)).toEqual(['/receptions']);
    });

    it('opens Administration on going to its sections, marks its closed title and keeps what the person left across a remount (S4, R3, R4)', async () => {
        inertia.page.url = '/manage/roles';
        const openMenu = await loadMenu(['manager']);
        let menu = openMenu();
        await nextTick();

        expect(isExpanded(menu)).toBe('true');
        expect(marked(menu)).toEqual(['/manage/roles']);

        await trigger(menu).trigger('click');
        expect(isExpanded(menu)).toBe('false');
        expect(marked(menu)).toEqual(['Administració']);
        expect(trigger(menu).attributes('data-active')).toBe('true');

        // A filter on the same page is not going to the section again.
        await visit('/manage/roles?search=a');
        menu.unmount();
        menu = openMenu();
        expect(isExpanded(menu)).toBe('false');

        await visit('/manage/settings');
        expect(isExpanded(menu)).toBe('true');
        expect(marked(menu)).toEqual(['/manage/settings']);

        await visit('/manage/cycles');
        expect(isExpanded(menu)).toBe('true');
        expect(trigger(menu).attributes('data-active')).toBe('false');
    });

    it('writes no open state on a server render, which every person shares', async () => {
        const { useAdministrationGroup } =
            await import('@/composables/useAdministrationGroup');
        vi.stubGlobal('window', undefined);
        const server = useAdministrationGroup(
            () => 'roles',
            () => true,
        );
        vi.unstubAllGlobals();
        const nextPerson = useAdministrationGroup(
            () => 'cycles',
            () => false,
        );

        expect(server.isOpen.value).toBe(true);
        expect(nextPerson.isOpen.value).toBe(false);
    });

    it('shows one named icon per section in the narrow menu, groups apart and Administration included (S6, R5)', async () => {
        inertia.page.url = '/manage/cycles';
        const menu = (await loadMenu(['manager'], { narrow: true }))();

        expect(shownLinks(menu)).toEqual([
            '/dashboard',
            ...cooperative,
            ...catalogue,
            '/manage/accounts',
            '/manage/roles',
            '/manage/settings',
        ]);
        expect(menu.findAll('button')).toHaveLength(0);
        expect(menu.findAll('[data-slot="sidebar-separator"]')).toHaveLength(3);
        for (const link of menu.findAll('a')) {
            expect(link.get('span').classes()).toContain('sr-only');
        }
    });

    it('shows the name on keyboard focus, also when the focus scrolls the narrow menu (S6, R5)', async () => {
        inertia.page.url = '/dashboard';
        const menu = (await loadMenu(['manager'], { narrow: true }))();
        const list = menu.get('[data-slot="sidebar-content"]').element;

        const accounts = menu.get<HTMLAnchorElement>(
            'a[href="/manage/accounts"]',
        ).element;

        // Focus that has already left asks for no name.
        accounts.focus();
        accounts.blur();
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(document.querySelector('[role="tooltip"]')).toBeNull();

        accounts.focus();
        await flushPromises();
        // Not yet: a tooltip open during the focus scroll closes for good.
        expect(document.querySelector('[role="tooltip"]')).toBeNull();
        // The browser scrolls a focused link into view, and the tooltip closes on that scroll.
        list.dispatchEvent(new Event('scroll'));

        await vi.waitFor(() =>
            expect(
                document.querySelector('[role="tooltip"]')?.textContent,
            ).toBe('Comptes'),
        );
        menu.unmount();
    });

    it('asks for no name after a press, whose focus is not visible (R5)', async () => {
        inertia.page.url = '/dashboard';
        const menu = (await loadMenu(['manager'], { narrow: true }))();
        const accounts = menu.get<HTMLAnchorElement>(
            'a[href="/manage/accounts"]',
        ).element;
        // jsdom calls every focus visible; a browser does not after a press.
        const matches = accounts.matches.bind(accounts);
        vi.spyOn(accounts, 'matches').mockImplementation(
            (selector) => selector !== ':focus-visible' && matches(selector),
        );

        accounts.dispatchEvent(new Event('pointerdown'));
        accounts.focus();
        document.dispatchEvent(new Event('pointerup'));
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(document.querySelector('[role="tooltip"]')).toBeNull();
        menu.unmount();
    });

    it.each([
        { place: 'above', top: 40, scrollTop: 140 },
        { place: 'below', top: 400, scrollTop: 344 },
        { place: 'inside', top: 150, scrollTop: 200 },
    ])(
        'brings the current section into view when it is $place the list (R16)',
        async ({ top, scrollTop }) => {
            vi.spyOn(
                HTMLElement.prototype,
                'getBoundingClientRect',
            ).mockImplementation(function (this: HTMLElement) {
                if (this.dataset.slot === 'sidebar-content') {
                    this.scrollTop ||= 200;
                    return new DOMRect(0, 100, 250, 200);
                }
                return new DOMRect(0, top, 250, 44);
            });
            inertia.page.url = '/manage/stock';
            const menu = (await loadMenu(['manager']))();
            await nextTick();

            expect(
                menu.get('[data-slot="sidebar-content"]').element.scrollTop,
            ).toBe(scrollTop);
            vi.restoreAllMocks();
        },
    );
});
