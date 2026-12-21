import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import type { DefineComponent } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import { initializeTheme } from '@/composables/useAppearance';
import { installTranslations } from '@/lib/i18n';

/*
 * Deterministic review fixture for the slice 8 detail pages (spec 005): the reception page in the landing identity.
 * Only the HTTP client is mocked: the real Inertia router, layouts, pages and portals run. The `can` flags follow
 * GetReception (validate before validation, distribute after it, reopen once distributed), unlike the C1 fixture.
 * It proves presentation, never persistence or authorization.
 */
const query = new URLSearchParams(window.location.search);
const fixtureUrl = window.location.href;
const pageName = query.get('page') ?? 'Receptions/Show';
const state = query.get('state') ?? 'unvalidated';
const roles = (query.get('role') ?? 'manager').split(',');
const components = import.meta.glob('../pages/**/*.vue', {
    eager: true,
}) as Record<string, { default: DefineComponent }>;
if (!components[`../pages/${pageName}.vue`]) {
    throw new Error(`Unknown visual page: ${pageName}`);
}

const mode = query.get('mode');
localStorage.setItem(
    'appearance',
    mode === 'light' || mode === 'dark' ? mode : 'system',
);
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const allocation = (
    householdId: string,
    householdName: string,
    quantity: string,
) => ({
    householdId,
    householdName,
    ordered: quantity,
    allocated: quantity,
    byHand: false,
    delivered: quantity,
    adjusted: false,
});
const product = (
    productId: string,
    name: string,
    over: Record<string, unknown> = {},
) => ({
    productId,
    name,
    unit: 'kg',
    variable: false,
    nobodyOrdered: false,
    ordered: '12.000',
    received: '12.000',
    allocated: '12.000',
    delivered: '12.000',
    difference: '0.000',
    balanced: true,
    balancedForDistribution: true,
    hasManualAllocations: false,
    hasAdjustments: false,
    allocations: [
        allocation('household-1', 'Família Soler', '7.000'),
        allocation('household-2', 'Família Puig', '5.000'),
    ],
    ...over,
});
const unbalanced = product('tomato', 'Tomàquet de pera', {
    received: '10.000',
    difference: '2.000',
    balanced: false,
    balancedForDistribution: false,
});
const balanced = product('onion', 'Ceba tendra');

type Scenario = {
    products: ReturnType<typeof product>[];
    distribution: Record<string, boolean>;
    can: Record<string, boolean>;
};
const settler = {
    edit: true,
    validate: false,
    distribute: false,
    reopen: false,
};
const scenarios: Record<string, Scenario> = {
    unvalidated: {
        products: [unbalanced, balanced],
        distribution: { validated: false, distributed: false, settled: false },
        can: { ...settler, validate: true },
    },
    validated: {
        products: [unbalanced, balanced],
        distribution: { validated: true, distributed: false, settled: false },
        can: { ...settler, distribute: true },
    },
    ready: {
        products: [balanced],
        distribution: { validated: true, distributed: false, settled: false },
        can: { ...settler, distribute: true },
    },
    distributed: {
        products: [balanced],
        distribution: {
            validated: true,
            distributed: true,
            settled: true,
            closed: false,
        },
        can: { ...settler, edit: false, reopen: true },
    },
    receiver: {
        products: [unbalanced, balanced],
        distribution: { validated: false, distributed: false, settled: false },
        can: settler,
    },
    empty: {
        products: [],
        distribution: { validated: false, distributed: false, settled: false },
        can: { ...settler, validate: true },
    },
};
const scenario = scenarios[state] ?? scenarios.unvalidated;

const page = {
    component: pageName,
    url: '/receptions/cycle-1/producer-1',
    version: 'detail-pattern-landing',
    props: {
        name: 'Guixa',
        locale: 'ca',
        errors: {},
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
            roles,
        },
        roleAreas: [
            { role: 'manager', label: 'Cooperative', href: '/manage/cycles' },
        ],
        sidebarOpen: true,
        reception: {
            cycleId: 'cycle-1',
            producerId: 'producer-1',
            producerName: 'Hort de la Plana',
            pickupDate: '2026-11-14',
            products: scenario.products,
            unorderedOptions: [
                {
                    productId: 'pepper',
                    name: 'Pebrot',
                    unit: 'kg',
                    variable: false,
                },
            ],
        },
        distribution: scenario.distribution,
        can: scenario.can,
        households: [
            { id: 'household-1', name: 'Família Soler' },
            { id: 'household-2', name: 'Família Puig' },
            { id: 'household-3', name: 'Família Vidal' },
        ],
    },
};

http.setClient({
    request: async () => ({
        status: 200,
        data: JSON.stringify(page),
        headers: { 'x-inertia': 'true' },
    }),
});

const initialPage = document.createElement('script');
initialPage.type = 'application/json';
initialPage.dataset.page = 'app';
initialPage.textContent = JSON.stringify(page);
document.body.append(initialPage);

const sleep = (ms: number) =>
    new Promise((resolve) => window.setTimeout(resolve, ms));
// Colour transitions must finish before a value is recorded.
const settle = async () => {
    await sleep(50);
    for (let attempt = 0; attempt < 40; attempt++) {
        const running = document
            .getAnimations()
            .filter((animation) => animation.playState === 'running');
        if (running.length === 0) return;
        await Promise.allSettled(
            running.map((animation) => animation.finished),
        );
        await sleep(25);
    }
};

void createInertiaApp({
    resolve: (name) => components[`../pages/${name}.vue`].default,
    layout: () => AppLayout,
    withApp: (app, { page: initial }) => {
        installTranslations(app, initial.props.locale);
    },
    progress: false,
}).then(async () => {
    await settle();
    document.body.dataset.visualReady = state;
    const restore = () =>
        window.history.replaceState(window.history.state, '', fixtureUrl);
    restore();
    window.setTimeout(restore, 100);
});
