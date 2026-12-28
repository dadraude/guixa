import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import { createApp, h } from 'vue';
import type { DefineComponent } from 'vue';
import { initializeTheme } from '@/composables/useAppearance';
import { fixtureRoleAreas } from '@/fixtures/roleAreas';
import AppLayout from '@/layouts/AppLayout.vue';
import { installTranslations } from '@/lib/i18n';
import Show from '@/pages/Receptions/Show.vue';

/*
 * Received totals inside the real signed-in shell (005 T67, R43-R46). Only the HTTP client is mocked, so it proves
 * presentation and interaction, never persistence or authorization. `state` is normal, busy, refused or dialog;
 * `mode` and `text` set the appearance and text size. Results are written as data-ev-* on the body.
 */
const query = new URLSearchParams(window.location.search);
const state = query.get('state') ?? 'normal';

localStorage.setItem('appearance', query.get('mode') ?? 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const product = (
    productId: string,
    name: string,
    unit: string,
    byHand = false,
) => ({
    productId,
    name,
    unit,
    variable: false,
    nobodyOrdered: false,
    ordered: '10.000',
    received: '10.000',
    allocated: '10.000',
    delivered: '10.000',
    difference: '0.000',
    balanced: true,
    balancedForDistribution: true,
    hasManualAllocations: byHand,
    hasAdjustments: false,
    allocations: [
        {
            householdId: 'soler',
            householdName: 'Família Soler i Puig de la Vall',
            ordered: '10.000',
            allocated: '10.000',
            byHand,
            delivered: '10.000',
            adjusted: false,
        },
    ],
});

const fixtureUrl = window.location.pathname + window.location.search;
const page = {
    component: 'Receptions/Show',
    // Inertia writes this to the address bar, which the visual runner compares with the case URL.
    url: fixtureUrl,
    version: 'signed-in-reception',
    clearHistory: false,
    encryptHistory: false,
    rescuedProps: [],
    flash: {},
    rememberedState: {},
    props: {
        name: 'Guixa',
        locale: 'ca',
        errors: {},
        reception: {
            cycleId: 'cycle-1',
            producerId: 'producer-1',
            producerName: 'Hort de la Plana',
            pickupDate: '2027-01-14',
            products: [
                product('tomato', 'Tomàquet de penjar', 'kg'),
                product('lettuce', 'Enciam de roure', 'u', true),
            ],
            unorderedOptions: [],
        },
        distribution: {
            validated: false,
            distributed: false,
            settled: false,
        },
        can: { edit: true, validate: true, distribute: false, reopen: false },
        households: [],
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
            roles: ['manager'],
        },
        roleAreas: fixtureRoleAreas(['manager']),
        sidebarOpen: true,
    },
};

const requests: string[] = [];
const record = (name: string, value: string | number | undefined) =>
    document.body.setAttribute(`data-ev-${name}`, String(value));
http.setClient({
    request: async (config: {
        url: string;
        method?: string;
        headers?: Record<string, unknown>;
    }) => {
        requests.push(
            `${config.method?.toLowerCase()} ${new URL(config.url, window.location.origin).pathname}`,
        );
        record('requests', requests.join(' ; '));
        if (state === 'busy') return new Promise(() => {});
        const bag = String(config.headers?.['X-Inertia-Error-Bag']);
        const errors =
            state === 'refused'
                ? {
                      [bag]: {
                          domain: 'La quantitat rebuda ha de ser zero o més.',
                      },
                  }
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
    document.querySelector<T>(selector)!;
const type = (id: string, value: string) => {
    const input = find(`#received-${id}`);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
};
const save = async (id: string) => {
    const button = find<HTMLButtonElement>(`[data-test="save-received-${id}"]`);
    button.focus();
    button.click();
    await sleep(400);
};

// A live appearance and text change reflows the page; the drafts must survive it.
async function flipAppearance() {
    const root = document.documentElement;
    const [dark, size] = [root.classList.contains('dark'), root.style.fontSize];
    root.classList.toggle('dark', !dark);
    root.style.fontSize = size === '32px' ? '16px' : '32px';
    await sleep(200);
    root.classList.toggle('dark', dark);
    root.style.fontSize = size;
    await sleep(200);
}

async function run() {
    await sleep(300);
    type('lettuce', '11');
    type('tomato', state === 'refused' ? '-1' : '8,5');
    if (state === 'busy' || state === 'refused') await save('tomato');
    if (state === 'dialog') await save('lettuce');
    else await flipAppearance();
    record('tomato', find('#received-tomato').value);
    record('lettuce', find('#received-lettuce').value);
    record('requests', requests.join(' ; '));
    if (state === 'normal') find('#received-tomato').focus();
    record('focus', document.activeElement?.id);
    document.body.setAttribute('data-visual-ready', '');
}

void createInertiaApp({
    page,
    resolve: () => Show as unknown as DefineComponent,
    layout: () => AppLayout,
    setup({ el, App, props, plugin }) {
        const app = createApp({ render: () => h(App, props) });
        installTranslations(app, page.props.locale);
        app.use(plugin).mount(el!);
        void run();
    },
    progress: false,
});
