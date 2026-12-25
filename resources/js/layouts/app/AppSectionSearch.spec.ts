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
import { defineComponent, h, reactive } from 'vue';
import { installTranslations } from '@/lib/i18n';
import { sectionMap } from '@/lib/sectionMap';
import dictionary from '../../../../lang/ca.json';
import AppSidebarLayout from './AppSidebarLayout.vue';

const inertia = vi.hoisted(() => ({
    page: { url: '', props: {} as Record<string, unknown> },
    visit: vi.fn(),
}));

vi.mock('@inertiajs/vue3', () => ({
    Link: defineComponent({
        props: { href: { type: [String, Object], required: true } },
        setup:
            (_, { slots }) =>
            () =>
                h('a', { href: '#' }, slots.default?.()),
    }),
    router: { visit: inertia.visit },
    usePage: () => inertia.page,
}));

vi.mock('@/components/NavUser.vue', () => ({
    default: () => h('button', 'Account'),
}));

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64)';

let wrapper: ReturnType<typeof mount> | undefined;
// The page's own field, which a visit can take away.
let pageState: { field: boolean };

async function signIn({
    roles = ['manager'],
    at = '/manage/cycles',
    agent = LINUX,
    mobile = false,
    narrow = false,
} = {}) {
    Object.assign(inertia.page, {
        url: at,
        props: {
            sidebarOpen: !narrow,
            roleAreas: roles.map((role) => ({ role })),
        },
    });
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(agent);
    vi.stubGlobal('matchMedia', () => ({
        matches: mobile,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
    pageState = reactive({ field: true });
    wrapper = mount(
        {
            render: () =>
                h(AppSidebarLayout, null, {
                    default: () =>
                        pageState.field ? h('input', { id: 'field' }) : null,
                }),
        },
        { attachTo: document.body, global: { plugins: [installTranslations] } },
    );
    await settle();
}

// Dialog presence, focus scopes and the listbox all act after a tick or a timer.
async function settle() {
    for (let turn = 0; turn < 3; turn += 1) {
        await flushPromises();
        await new Promise((resolve) => setTimeout(resolve, 5));
    }
}

const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    document.querySelector<T>(selector);
const searchDialog = () => find('[data-test="section-search-dialog"]');
const field = () => find<HTMLInputElement>('input[role="combobox"]')!;
const options = () => [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
];
const names = () =>
    options().map(
        (option) => option.querySelector('[data-part="name"]')!.textContent,
    );
const selected = () =>
    document
        .getElementById(field().getAttribute('aria-activedescendant') ?? '')
        ?.querySelector('[data-part="name"]')?.textContent;
const control = () => find('[data-test="section-search"]')!;

async function press(
    key: string,
    modifiers: KeyboardEventInit = {},
    target: Element = document.activeElement ?? document.body,
) {
    const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...modifiers,
    });
    target.dispatchEvent(event);
    await settle();

    return event;
}
const shortcut = () => press('k', { ctrlKey: true });

async function type(text: string) {
    field().value = text;
    field().dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
}

async function click(element: Element) {
    (element as HTMLElement).click();
    await settle();
}

// A press leaves the control unfocused, as in Safari.
const openFromControl = () => click(control());

beforeEach(() => {
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
});

afterEach(async () => {
    wrapper?.unmount();
    wrapper = undefined;
    await settle();
    document.body.innerHTML = '';
    inertia.visit.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('section search', () => {
    it('opens from a form field with the shortcut and goes to the typed section with Enter (S8)', async () => {
        await signIn();
        find('#field')!.focus();

        await shortcut();
        expect(document.activeElement).toBe(field());
        expect(field().value).toBe('');

        await type('cist');
        await press('Enter');

        expect(inertia.visit).toHaveBeenCalledTimes(1);
        expect(inertia.visit.mock.calls[0]![0]).toMatchObject({
            url: '/finance/baskets',
        });
        expect(searchDialog()).toBeNull();
    });

    it('lists the sections of the menu and the account pages with icon, name, group and current section (R10, R13)', async () => {
        await signIn({ roles: ['catalogue'], at: '/catalogue/stock/items' });

        await openFromControl();

        expect(
            options().map((option) => [
                option.querySelector('[data-part="name"]')!.textContent,
                option.querySelector('[data-part="group"]')?.textContent,
                option.querySelector('[data-part="current"]')?.textContent,
                option.querySelectorAll('svg').length,
            ]),
        ).toEqual([
            ['Inici', undefined, undefined, 1],
            ['Productors', 'Catàleg i estoc', 'Secció actual', 1],
            ['Envasos retornables', 'Catàleg i estoc', undefined, 1],
            ['Perfil', 'El meu compte', undefined, 1],
            ['Seguretat', 'El meu compte', undefined, 1],
            ['Aparença', 'El meu compte', undefined, 1],
        ]);
    });

    it('selects the first result on every change, moves with the arrows and keeps a selection when the pointer leaves (R14)', async () => {
        await signIn();
        await openFromControl();
        const first = names()[0];
        const second = names()[1];
        expect(selected()).toBe(first);
        expect(find('[role="status"]')!.textContent).toBe(
            `Resultats: ${options().length}`,
        );

        await press('ArrowDown');
        expect(selected()).toBe(second);
        expect(
            options().map((option) => option.getAttribute('aria-selected')),
        ).toEqual(options().map((_, index) => String(index === 1)));

        options()[2]!.dispatchEvent(
            new MouseEvent('pointermove', { bubbles: true }),
        );
        await settle();
        expect(selected()).toBe(names()[2]);
        find('[data-test="section-search-results"]')!.dispatchEvent(
            new MouseEvent('pointerleave'),
        );
        await settle();
        expect(selected()).toBe(names()[2]);

        await press('Escape');
        await openFromControl();
        expect(selected()).toBe(first);

        await type('cist');
        expect(selected()).toBe('Cistelles');
        expect(find('[role="status"]')!.textContent).toBe('Resultats: 1');
    });

    it.each(['rols', 'cicles'])(
        'tells a Catalogue-only account that no section matches %o, keeps the text and ignores Enter (S10)',
        async (text) => {
            await signIn({
                roles: ['catalogue'],
                at: '/catalogue/stock/items',
            });
            await openFromControl();

            await type(text);
            await press('Enter');

            expect(options()).toHaveLength(0);
            const status = find('[role="status"]')!;
            expect(status.textContent).toBe('Cap secció coincideix.');
            expect(status.classList).not.toContain('sr-only');
            expect(field().value).toBe(text);
            expect(searchDialog()).not.toBeNull();
            expect(inertia.visit).not.toHaveBeenCalled();
        },
    );

    it.each([
        ['saldo', ['Unitats de convivència']],
        ['cataleg', ['Productors', 'Estoc', 'Envasos retornables']],
    ])(
        'finds the sections of the signed-in roles for %o by synonym or group (R11, R12)',
        async (text, expected) => {
            await signIn();
            await openFromControl();

            await type(text);

            expect(names()).toEqual(expected);
        },
    );

    it('has Catalan synonyms for every section and account page (R12)', async () => {
        await signIn({
            roles: ['member', 'manager', 'finance', 'catalogue', 'producer'],
        });
        await openFromControl();

        const listed = options().map((option) => option.dataset.section!);

        // A new section that these roles do not reach must not slip past the check.
        expect(listed).toEqual(
            expect.arrayContaining(
                sectionMap.flatMap((group) =>
                    group.sections.map((section) => section.id),
                ),
            ),
        );
        const words = dictionary as Record<string, string>;
        expect(
            listed.filter((id) => !words[`navigation.synonyms.${id}`]?.trim()),
        ).toEqual([]);
    });

    it('goes to a pressed result and keeps the typed text out of the visit and the field (R10, R14)', async () => {
        await signIn();
        await openFromControl();
        await type('rol');

        expect(field().getAttribute('name')).toBeNull();
        expect(field().autocomplete).toBe('off');
        await click(options()[0]!);

        expect(inertia.visit.mock.calls[0]![0]).toMatchObject({
            url: '/manage/roles',
        });
        expect(Object.keys(inertia.visit.mock.calls[0]![1])).toEqual([
            'onFinish',
        ]);
        expect(searchDialog()).toBeNull();

        await openFromControl();
        expect(field().value).toBe('');
    });

    it.each([
        ['closes without a visit on the open page (S13)', '/manage/cycles', 0],
        [
            'goes to the section from a page below it (D6)',
            '/manage/cycles/7',
            1,
        ],
    ])('choosing the current section %s', async (_, at, visits) => {
        await signIn({ at });
        await openFromControl();
        await type('cicles');
        expect(find('[data-part="current"]')!.textContent).toBe(
            'Secció actual',
        );

        await press('Enter');

        expect(inertia.visit).toHaveBeenCalledTimes(visits);
        expect(searchDialog()).toBeNull();
    });

    it.each([
        ['an Apple device', MAC, { metaKey: true }, { ctrlKey: true }, '⌘K'],
        [
            'another device',
            LINUX,
            { ctrlKey: true },
            { metaKey: true },
            'Ctrl K',
        ],
    ])(
        'opens and closes only with the shortcut of %s, which its control shows (R9)',
        async (_, agent, own, other, label) => {
            await signIn({ agent });
            expect(control().querySelector('kbd')!.textContent).toBe(label);

            for (const modifiers of [
                other,
                { ...own, shiftKey: true },
                { ...own, altKey: true },
            ]) {
                const ignored = await press('k', modifiers);
                expect(searchDialog()).toBeNull();
                expect(ignored.defaultPrevented).toBe(false);
            }

            const taken = await press('k', own);
            expect(searchDialog()).not.toBeNull();
            expect(taken.defaultPrevented).toBe(true);

            // A held shortcut must not toggle the dialog, nor reach the browser.
            const held = await press('k', { ...own, repeat: true });
            expect(searchDialog()).not.toBeNull();
            expect(held.defaultPrevented).toBe(true);

            await press('k', own);
            expect(searchDialog()).toBeNull();
        },
    );

    it('ignores a keydown that names no key, such as the one an autofill sends', async () => {
        await signIn();
        const failed = vi.fn((event: Event) => event.preventDefault());
        window.addEventListener('error', failed);

        window.dispatchEvent(new Event('keydown'));
        window.removeEventListener('error', failed);

        expect(failed).not.toHaveBeenCalled();
    });

    it.each([
        ['names itself when the focus is visible', true, 'Cerca seccions'],
        ['stays unnamed when the focus is not visible', false, undefined],
    ])(
        'the narrow control, given focus back on close, %s (R5)',
        async (_, visible, tooltip) => {
            await signIn({ narrow: true });
            // jsdom calls every focus visible; a browser does not after a press.
            const matches = control().matches.bind(control());
            vi.spyOn(control(), 'matches').mockImplementation((selector) =>
                selector === ':focus-visible' ? visible : matches(selector),
            );
            await openFromControl();

            await click(
                searchDialog()!.querySelector('[data-slot="dialog-close"]')!,
            );

            expect(document.activeElement).toBe(control());
            expect(find('[role="tooltip"]')?.textContent).toBe(tooltip);
        },
    );

    it('shows an icon without a shortcut in the narrow menu (R9)', async () => {
        await signIn({ narrow: true });

        expect(control().querySelector('kbd')).toBeNull();
        expect(control().querySelector('span')!.classList).toContain('sr-only');
    });

    it.each([
        ['a dialog', 'div', { role: 'dialog' }],
        ['a confirmation', 'div', { role: 'alertdialog' }],
        ['a native dialog', 'dialog', { open: '' }],
    ])(
        'does nothing with the shortcut while %s is open (S12)',
        async (_, tag, attributes) => {
            await signIn();
            const other = document.createElement(tag);
            Object.entries(attributes).forEach(([name, value]) =>
                other.setAttribute(name, value),
            );
            document.body.append(other);

            const event = await shortcut();

            expect(searchDialog()).toBeNull();
            expect(event.defaultPrevented).toBe(true);
        },
    );

    it.each([
        ['Escape', () => press('Escape')],
        [
            'the close control',
            () =>
                click(
                    searchDialog()!.querySelector(
                        '[data-slot="dialog-close"]',
                    )!,
                ),
        ],
        [
            'an outside press',
            async () => {
                const overlay = find('[data-slot="dialog-overlay"]')!;
                overlay.dispatchEvent(
                    new PointerEvent('pointerdown', { bubbles: true }),
                );
                await click(overlay);
            },
        ],
    ])(
        'returns focus where it was after %s, without a visit (S12)',
        async (_, close) => {
            await signIn();
            find('#field')!.focus();
            await shortcut();

            await close();

            expect(searchDialog()).toBeNull();
            expect(document.activeElement).toBe(find('#field'));
            expect(inertia.visit).not.toHaveBeenCalled();
        },
    );

    it('returns focus to the control that opened it, even when the press did not focus it (S12)', async () => {
        await signIn();
        await openFromControl();

        await press('Escape');

        expect(document.activeElement).toBe(control());
    });

    it.each([
        [
            'its control',
            () =>
                click(
                    find('[data-mobile="true"] [data-test="section-search"]')!,
                ),
        ],
        ['the shortcut', () => shortcut()],
    ])(
        'replaces the mobile menu when opened with %s and returns focus to the menu control (S12, D2)',
        async (_, open) => {
            await signIn({ mobile: true });
            const toggle = find('button[data-sidebar="trigger"]')!;
            await click(toggle);
            expect(find('[data-mobile="true"]')).not.toBeNull();

            await open();
            expect(find('[data-mobile="true"]')).toBeNull();
            expect(document.activeElement).toBe(field());

            await press('Escape');
            expect(document.activeElement).toBe(toggle);
        },
    );

    it('closes an open menu of the app bar with the shortcut and returns focus to its control', async () => {
        await signIn();
        const opener = find('button[aria-haspopup="menu"]')!;
        opener.focus();
        await press('Enter');
        expect(find('[role="menu"]')!.contains(document.activeElement)).toBe(
            true,
        );

        await shortcut();
        expect(find('[role="menu"]')).toBeNull();
        expect(document.activeElement).toBe(field());

        await press('Escape');
        expect(document.activeElement).toBe(opener);
    });

    it.each([
        [
            'content when a visit removes the focused element while the dialog is closing',
            true,
            true,
        ],
        [
            'content when a visit removes the focused element after the dialog has closed',
            false,
            true,
        ],
        ['same element when a visit leaves it in place', false, false],
    ])('focuses the %s (S12)', async (_, whileClosing, removed) => {
        await signIn();
        find('#field')!.focus();
        const remove = () => {
            pageState.field = !removed;
        };
        if (whileClosing) inertia.visit.mockImplementation(remove);
        await shortcut();
        await type('rols');
        await press('Enter');

        if (!whileClosing) {
            expect(document.activeElement).toBe(find('#field'));
            remove();
            await settle();
            inertia.visit.mock.calls[0]![1].onFinish();
            await settle();
        }

        expect(document.activeElement).toBe(
            find(removed ? '#main-content' : '#field'),
        );
    });
});
