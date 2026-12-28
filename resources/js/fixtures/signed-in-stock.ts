import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import { createApp, h } from 'vue';
import type { DefineComponent } from 'vue';
import { initializeTheme } from '@/composables/useAppearance';
import AppLayout from '@/layouts/AppLayout.vue';
import { installTranslations } from '@/lib/i18n';
import Create from '@/pages/Manage/Stock/Create.vue';

/*
 * Stock creation inside the real signed-in shell (005 T63, R40, R44-R46). Only the HTTP client is mocked, so it proves
 * presentation and interaction, never persistence or authorization. `state` is invalid, corrected, busy, cancel or
 * long-name; `mode` and `text` set the appearance and text size. Results are written as data-ev-* on the body.
 */
const query = new URLSearchParams(window.location.search);
const state = query.get('state') ?? 'default';

localStorage.setItem('appearance', query.get('mode') ?? 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const fixtureUrl = window.location.pathname + window.location.search;
const page = {
    component: 'Manage/Stock/Create',
    // Inertia writes this to the address bar, which the visual runner compares with the case URL.
    url: fixtureUrl,
    version: 'signed-in-stock',
    clearHistory: false,
    encryptHistory: false,
    rescuedProps: [],
    flash: {},
    rememberedState: {},
    props: {
        name: 'Guixa',
        locale: 'ca',
        errors: {},
        producer: {
            id: 'producer-1',
            name:
                state === 'long-name'
                    ? 'Cooperativa agroecològica de la Vall de Sant Daniel i rodalies de Girona'
                    : 'Can Serra',
        },
        auth: {
            user: {
                id: 'account-1',
                name: 'Maria Soler',
                email: 'maria@example.test',
                avatar: '',
                email_verified_at: '2026-10-01T12:00:00Z',
                created_at: '2026-10-01T12:00:00Z',
                updated_at: '2026-10-01T12:00:00Z',
            },
            roles: ['catalogue'],
        },
        roleAreas: [
            {
                role: 'catalogue',
                label: 'Catalogue',
                href: '/catalogue/producers',
            },
        ],
        sidebarOpen: true,
    },
};

const requests: string[] = [];
http.setClient({
    request: async (config: {
        url: string;
        method?: string;
        data?: unknown;
    }) => {
        const path = new URL(config.url, window.location.origin).pathname;
        const method = (config.method ?? 'get').toLowerCase();
        requests.push(`${method} ${path}`);
        if (state === 'busy') return new Promise(() => {});
        const price =
            config.data instanceof FormData
                ? config.data.get('price')
                : (config.data as { price?: string } | undefined)?.price;
        const errors: Record<string, string> = /[.,]\d{3}/.test(
            typeof price === 'string' ? price : '',
        )
            ? { price: 'El preu ha de tenir com a màxim dos decimals.' }
            : {};

        return {
            status: 200,
            data: JSON.stringify({ ...page, props: { ...page.props, errors } }),
            headers: { 'x-inertia': 'true' },
        };
    },
});

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const find = <T extends HTMLElement = HTMLInputElement>(selector: string) =>
    document.querySelector<T>(`.signed-in-stock ${selector}`)!;
const record = (name: string, value: string | number | boolean | undefined) =>
    document.body.setAttribute(`data-ev-${name}`, String(value));
const type = (id: string, value: string) => {
    const input = find(`#${id}`);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
};
const submit = async () => {
    find<HTMLButtonElement>('[data-test="save-stock-product"]').click();
    await sleep(300);
};
const draft = () =>
    [
        ...['name', 'unit', 'price', 'containers_per_unit'].map(
            (id) => find(`#${id}`).value,
        ),
        find('#variable').checked,
    ].join('|');

// Unit and price pair only while the column has 48rem; every other field, and the actions, follow in reading order.
function recordLayout() {
    const box = (selector: string) => find(selector).getBoundingClientRect();
    const [name, unit, price, containers, variable, actions] = [
        '#name',
        '#unit',
        '#price',
        '#containers_per_unit',
        '#variable',
        '.signed-in-stock-actions',
    ].map(box);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const column = document.querySelector<HTMLElement>('.material-app-column');
    const wide = (column ?? document.body).clientWidth >= 48 * rem;
    const paired = Math.abs(unit.top - price.top) < 1;
    const after = [
        [name, unit],
        [price, containers],
        [containers, variable],
        [variable, actions],
    ].every(([first, next]) => next.top >= first.bottom);
    record(
        'layout',
        after && paired === wide && (wide || price.top >= unit.bottom),
    );
    const beforeDivider =
        actions.top -
        find('.pilot-editor-check').getBoundingClientRect().bottom;
    record('before-divider', beforeDivider / rem);
}

async function run() {
    await sleep(300);
    if (state === 'invalid' || state === 'corrected' || state === 'busy') {
        type('name', 'Mel de romaní');
        type('unit', 'pot');
        type('containers_per_unit', '2');
        find('#variable').click();
        type('price', state === 'busy' ? '6,55' : '6,555');
        await submit();
    }
    if (state === 'invalid') {
        record('focus', document.activeElement?.id);
        // A live appearance and text change reflows the form; the draft must survive it.
        const root = document.documentElement;
        const [dark, size] = [
            root.classList.contains('dark'),
            root.style.fontSize,
        ];
        root.classList.toggle('dark', !dark);
        root.style.fontSize = size === '32px' ? '16px' : '32px';
        await sleep(200);
        root.classList.toggle('dark', dark);
        root.style.fontSize = size;
        await sleep(200);
        record('draft', draft());
    }
    if (state === 'corrected') {
        type('price', '6,55');
        await submit();
    }
    if (state === 'cancel') {
        find('#variable').click();
        record('before-cancel', requests.length);
        find<HTMLElement>('[data-test="cancel-stock-product"]').click();
        await sleep(300);
        window.history.replaceState(window.history.state, '', fixtureUrl);
    }
    record('requests', requests.join(' ; '));
    if (state !== 'cancel') recordLayout();
    document.body.setAttribute('data-visual-ready', '');
}

void createInertiaApp({
    page,
    resolve: () => Create as unknown as DefineComponent,
    layout: () => AppLayout,
    setup({ el, App, props, plugin }) {
        const app = createApp({ render: () => h(App, props) });
        installTranslations(app, page.props.locale);
        app.use(plugin).mount(el!);
        void run();
    },
    progress: false,
});
