import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, router } from '@inertiajs/vue3';
import { createApp, defineComponent, h } from 'vue';
import type { DefineComponent } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import { initializeTheme } from '@/composables/useAppearance';
import { installTranslations } from '@/lib/i18n';

/*
 * Deterministic review fixture for the section search (spec 006). The real layout, menu and dialog run; every visit
 * is cancelled, so it proves presentation and interaction, never persistence or authorization.
 * `account` picks the roles, `at` the current path, `menu` is wide (default), narrow or drawer. With `search=open`
 * the dialog is opened from the menu's control, and `type` is then written in its field. `data-nav-split` lists the
 * words of the no-match message that break across lines.
 */
const query = new URLSearchParams(window.location.search);
const fixtureUrl = window.location.href;
const accounts: Record<string, string[]> = {
    manager: ['manager'],
    catalogue: ['catalogue'],
    all: ['member', 'manager', 'finance', 'catalogue', 'producer'],
};
const roles = accounts[query.get('account') ?? 'manager'];
const at = query.get('at') ?? '/manage/cycles';
const menu = query.get('menu') ?? 'wide';

const mode = query.get('mode');
localStorage.setItem('appearance', mode === 'dark' ? 'dark' : 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const sleep = (ms: number) =>
    new Promise((resolve) => window.setTimeout(resolve, ms));
const press = async (selector: string) => {
    document.querySelector<HTMLElement>(selector)!.click();
    await sleep(700);
};

router.on('before', (event) => {
    document.body.dataset.navVisit = event.detail.visit.url.pathname;
    return false;
});

const fixturePage = defineComponent({
    render: () =>
        h('section', { class: 'pilot-manager-page' }, [
            h('h1', 'Navegació'),
            h('input', {
                id: 'field',
                'data-slot': 'input',
                'aria-label': 'Camp',
                class: 'min-h-11 w-full px-3',
            }),
        ]),
});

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

// A word drawn on two lines has two boxes; in narrow enlarged text the no-match message must not break inside one.
function splitWords(root: Element): string[] {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const split: string[] = [];

    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of node.textContent!.matchAll(/\p{L}+/gu)) {
            const range = document.createRange();
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            if (range.getClientRects().length > 1) {
                split.push(match[0]);
            }
        }
    }

    return split;
}

async function ready() {
    await document.fonts.ready;
    await sleep(500);
    if (menu === 'drawer') {
        await press('button[data-sidebar="trigger"]');
    }
    if (query.get('search') === 'open') {
        await press(
            menu === 'drawer'
                ? '[data-mobile="true"] [data-test="section-search"]'
                : '[data-test="section-search"]',
        );
        const typed = query.get('type');
        if (typed) {
            const field = document.querySelector<HTMLInputElement>(
                'input[role="combobox"]',
            )!;
            field.value = typed;
            field.dispatchEvent(new Event('input', { bubbles: true }));
            await sleep(100);
        }
    }
    const dialog = document.querySelector(
        '[data-test="section-search-dialog"]',
    );
    if (dialog) {
        const message = dialog.querySelector('[role="status"]:not(.sr-only)');
        document.body.dataset.navSplit =
            (message && splitWords(message).join(',')) || '0';
    }
    document.body.dataset.navOverflow = String(
        document.documentElement.scrollWidth > window.innerWidth,
    );
    document.body.dataset.visualReady = menu;
    // Inertia writes the page url to the history; the runner expects the fixture's own.
    const restore = () =>
        window.history.replaceState(window.history.state, '', fixtureUrl);
    restore();
    window.setTimeout(restore, 100);
}
