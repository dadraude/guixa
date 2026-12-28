import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import { createApp, h } from 'vue';
import type { DefineComponent } from 'vue';
import { initializeTheme } from '@/composables/useAppearance';
import { fixtureRoleAreas } from '@/fixtures/roleAreas';
import AppLayout from '@/layouts/AppLayout.vue';
import { installTranslations } from '@/lib/i18n';
import Show from '@/pages/Manage/Households/Show.vue';

/*
 * The inline household rename inside the real signed-in shell (005 T66, R42, R44-R46). Only the HTTP client is mocked,
 * so it proves presentation and interaction, never persistence or authorization. `state` is refused, domain, blank,
 * draft, saved, cancel or busy; `mode` and `text` set the appearance and text size. Each state stops with the focus in
 * the field so the manifest drives the rest with real keys. Results are written as data-ev-* on the body.
 */
const query = new URLSearchParams(window.location.search);
const state = query.get('state') ?? 'refused';

localStorage.setItem('appearance', query.get('mode') ?? 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const longName =
    'Cooperativa agrícola de la Vall de les Hortes i del Ganxet tradicional de la plana';
const household = {
    id: 'household-1',
    name: longName,
    active: true,
    members: [
        {
            accountId: 'anna',
            name: 'Anna Puig',
            email: 'anna@example.test',
            invitationPending: false,
            invitationExpired: false,
            invitationExpiresAt: null,
        },
    ],
};
const fixtureUrl = window.location.pathname + window.location.search;
const page = {
    component: 'Manage/Households/Show',
    // Inertia writes this to the address bar, which the visual runner compares with the case URL.
    url: fixtureUrl,
    version: 'signed-in-rename',
    clearHistory: false,
    encryptHistory: false,
    rescuedProps: [],
    flash: {},
    rememberedState: {},
    props: {
        name: 'Guixa',
        locale: 'ca',
        errors: {},
        household,
        otherHouseholds: [],
        deactivationWarning: {
            householdId: household.id,
            householdName: household.name,
            balanceCents: 0,
            openBaskets: [],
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
        data?: unknown;
    }) => {
        const data =
            config.data instanceof FormData
                ? config.data.get('name')
                : (config.data as { name?: string } | undefined)?.name;
        const name = typeof data === 'string' ? data.trim() : '';
        requests.push(
            `${config.method?.toLowerCase()} ${new URL(config.url, window.location.origin).pathname} ${name}`,
        );
        record('requests', requests.join(' ; '));
        if (state === 'busy') return new Promise(() => {});
        const errors: Record<string, string> = {};
        if (!name) errors.name = 'El camp nom és obligatori.';
        if (state === 'domain') errors.domain = 'No s’ha trobat la llar.';
        const props = Object.keys(errors).length
            ? { ...page.props, errors }
            : { ...page.props, household: { ...household, name } };

        return {
            status: 200,
            data: JSON.stringify({ ...page, props }),
            headers: { 'x-inertia': 'true' },
        };
    },
});

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const find = <T extends HTMLElement = HTMLInputElement>(selector: string) =>
    document.querySelector<T>(selector)!;
const type = (value: string) => {
    const input = find('#rename');
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
};
const submit = async () => {
    find<HTMLButtonElement>(
        '.household-rename-form button[type=submit]',
    ).click();
    await sleep(300);
};

// A live appearance and text change reflows the form; the draft must survive it.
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

const drafts: Record<string, string> = {
    refused: '   ',
    domain: 'Can Rovira',
    blank: '',
    cancel: 'Esborrany',
    busy: 'Can Rovira',
    saved: 'Can Rovira',
};

async function run() {
    await sleep(300);
    find<HTMLButtonElement>('[data-test="rename-household"]').click();
    await sleep(100);
    // `saved` corrects a refused name, so it starts from a refusal.
    if (state === 'saved') {
        type('   ');
        await submit();
    }
    type(drafts[state] ?? longName);
    if (state === 'refused' || state === 'domain') {
        find('#rename').blur();
        await submit();
        record('focus', document.activeElement?.id);
        await flipAppearance();
        record('draft', JSON.stringify(find('#rename').value));
    }
    record('requests', requests.join(' ; '));
    find('#rename').focus();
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
