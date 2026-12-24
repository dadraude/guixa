import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, router } from '@inertiajs/vue3';
import { createApp, defineComponent, h, ref } from 'vue';
import type { DefineComponent } from 'vue';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import AppLayout from '@/layouts/AppLayout.vue';
import { initializeTheme } from '@/composables/useAppearance';
import { installTranslations } from '@/lib/i18n';

/*
 * Deterministic review fixture for the signed-in menu (spec 006). The real layout, menu and sheet run; every visit
 * is cancelled, so it proves presentation and interaction, never persistence or authorization.
 * `account` picks the roles, `at` the current path, `menu` is wide (default), narrow or drawer.
 */
const query = new URLSearchParams(window.location.search);
const fixtureUrl = window.location.href;
const accounts: Record<string, string[]> = {
    manager: ['manager'],
    receiver: ['receiver'],
    finance: ['finance'],
    all: ['member', 'manager', 'finance', 'catalogue', 'producer'],
};
const roles = accounts[query.get('account') ?? 'manager'];
const at = query.get('at') ?? '/dashboard';
const menu = query.get('menu') ?? 'wide';

const mode = query.get('mode');
localStorage.setItem('appearance', mode === 'dark' ? 'dark' : 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const set = (name: string, value: string) =>
    document.body.setAttribute(`data-nav-${name}`, value);
const sleep = (ms: number) =>
    new Promise((resolve) => window.setTimeout(resolve, ms));
const settle = async () => {
    await document.fonts.ready;
    await sleep(500);
};

router.on('before', (event) => {
    set('visit', event.detail.visit.url.pathname);
    return false;
});

// `probe=dialog` opens a dialog from the focused menu link with Enter, as a shortcut would while the link's tooltip
// is open: one Escape must then close the dialog.
const dialogOpen = ref(false);
if (query.get('probe') === 'dialog')
    window.addEventListener(
        'keydown',
        (event) => {
            if (event.key !== 'Enter' || dialogOpen.value) return;
            event.preventDefault();
            dialogOpen.value = true;
        },
        true,
    );

const fixturePage = defineComponent({
    render: () =>
        h('section', { class: 'pilot-manager-page' }, [
            h('h1', 'Navegació'),
            h(
                Dialog,
                {
                    open: dialogOpen.value,
                    'onUpdate:open': (open: boolean) =>
                        (dialogOpen.value = open),
                },
                {
                    default: () =>
                        h(DialogContent, null, {
                            default: () => [
                                h(DialogTitle, null, {
                                    default: () => 'Diàleg',
                                }),
                                h(DialogDescription, null, {
                                    default: () => 'Prova',
                                }),
                            ],
                        }),
                },
            ),
        ]),
});

// Recorded as attributes because the runner asserts attributes, not scroll positions.
const recordMenu = () => {
    const scroller = [
        ...document.querySelectorAll<HTMLElement>(
            '[data-slot="sidebar-content"]',
        ),
    ].find((element) => element.getClientRects().length > 0)!;
    const view = scroller.getBoundingClientRect();
    const inside = (element: Element) => {
        const box = element.getBoundingClientRect();
        return box.top >= view.top - 1 && box.bottom <= view.bottom + 1;
    };
    const current = scroller.querySelector('nav [aria-current]');
    set('current-in-view', current ? String(inside(current)) : 'none');
    set('scrollable', String(scroller.scrollHeight > scroller.clientHeight));
    set('overflow-y', getComputedStyle(scroller).overflowY);
    set('page-scroll', String(window.scrollY));
    set(
        'horizontal-overflow',
        String(
            document.documentElement.scrollWidth > window.innerWidth ||
                scroller.scrollWidth > scroller.clientWidth,
        ),
    );
    set(
        'cut-names',
        String(
            [
                ...scroller.querySelectorAll<HTMLElement>(
                    'nav [data-sidebar="menu-button"] > span:not(.sr-only)',
                ),
            ].filter((name) => name.scrollWidth > name.clientWidth).length,
        ),
    );
    const last = [...scroller.querySelectorAll<HTMLElement>('nav a')].at(-1)!;
    const r = (e: Element) => JSON.stringify(e.getBoundingClientRect());
    const before = scroller.scrollTop;
    scroller.scrollTop = scroller.scrollHeight;
    set('last-reachable', String(last.offsetParent === null || inside(last)));
    scroller.scrollTop = before;
};

const page = {
    component: 'Navigation',
    props: {
        errors: {},
        auth: {
            user: { id: 1, name: 'Marta Puig', email: 'marta@example.test' },
        },
        name: 'Guixa',
        sidebarOpen: menu !== 'narrow',
        roleAreas: roles.map((role) => ({
            role,
            label: role,
            href: `/${role}`,
        })),
    },
    url: at,
    version: null,
    clearHistory: false,
    encryptHistory: false,
    rescuedProps: [],
    flash: {},
    rememberedState: {},
};

void createInertiaApp({
    page,
    resolve: () => fixturePage as unknown as DefineComponent,
    layout: () => AppLayout,
    setup({ el, App, props, plugin }) {
        const app = createApp({ render: () => h(App, props) }).use(plugin);
        installTranslations(app, 'ca');
        app.mount(el);
        void ready();
    },
    progress: false,
});

async function ready() {
    await settle();
    if (menu === 'drawer') {
        document
            .querySelector<HTMLElement>('button[data-sidebar="trigger"]')!
            .click();
        await sleep(700);
    }
    recordMenu();
    document.body.dataset.visualReady = menu;
    // Inertia writes the page url to the history; the runner expects the fixture's own.
    const restore = () =>
        window.history.replaceState(window.history.state, '', fixtureUrl);
    restore();
    window.setTimeout(restore, 100);
}
