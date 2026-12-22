import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import type { DefineComponent } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import { initializeTheme } from '@/composables/useAppearance';
import { installTranslations } from '@/lib/i18n';
import { financeBasketRow } from '@/fixtures/financeBasketRow';

/*
 * Deterministic review fixture for the slice 8 detail pages (spec 005): reception, basket, household, cycle and wallet statement in the landing identity.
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

// Basket detail (T53). States: draft-empty, draft (with contents), validated, collected, cancelled, reversed,
// weekly-late, long-name, negative. `can` comes from the same derivation the server uses (withServerFlags).
const longHousehold =
    'Cooperativa agrícola de la Vall de les Hortes i del Ganxet tradicional de la plana';
// A name with no break point at all, so only `overflow-wrap` can keep it inside its box.
const unbrokenName =
    'Cooperativaagrícoladelavalldeleshortesidelganxettradicional';
const oil = (quantity = '2.000') => ({
    stockProductId: 'stock-1',
    name: 'Oli de gira-sol',
    unit: 'ampolla',
    quantity,
    unitPriceCents: 1150,
    amountCents: 2300,
});
const jar = {
    returnItemId: 'jar',
    name: 'Pot de vidre',
    amountCents: 150,
    quantity: 2,
    creditCents: 300,
};
const weeklyLine = {
    productId: 'tomato',
    name: 'Tomàquet de pera',
    unit: 'kg',
    ordered: '2.000',
    allocated: '2.000',
    quantity: '1.500',
    unitPriceCents: 400,
    amountCents: 600,
    effectiveQuantity: '1.500',
    effectiveAmountCents: 600,
    differsFromAllocation: true,
};
const basketBase = {
    id: 'basket-1',
    householdId: 'household-1',
    householdName: 'Família Soler',
    state: 'draft' as const,
    stockLines: [oil()],
    returnLines: [jar],
    totalCents: 2000,
    balanceCents: 5000,
    projectedBalanceCents: null,
    validatedAt: null,
    collectedAt: null,
};
const settledBase = {
    ...basketBase,
    state: 'validated' as const,
    validatedAt: '2026-11-12T08:15:00+00:00',
};
const basketRows: Record<string, () => App.Http.BasketRow> = {
    'draft-empty': () =>
        financeBasketRow({
            ...basketBase,
            stockLines: [],
            returnLines: [],
            totalCents: 0,
        }),
    draft: () => financeBasketRow(basketBase),
    validated: () => financeBasketRow(settledBase),
    collected: () =>
        financeBasketRow({
            ...settledBase,
            state: 'collected',
            collectedAt: '2026-11-13T09:00:00+00:00',
            effectiveTotalCents: 1700,
            adjustments: [
                {
                    id: 'adjustment-1',
                    amountCents: -300,
                    reason: 'Ampolla trencada',
                    authorName: 'Maria Soler',
                    occurredAt: '2026-11-13T09:00:00+00:00',
                    lines: [],
                },
            ],
        }),
    cancelled: () => financeBasketRow({ ...basketBase, state: 'cancelled' }),
    reversed: () =>
        financeBasketRow({
            ...settledBase,
            returnLines: [],
            pendingCollection: false,
            effectiveTotalCents: 0,
            stockLines: [
                {
                    ...oil(),
                    effectiveQuantity: '0.000',
                    effectiveAmountCents: 0,
                },
            ],
        }),
    weekly: () =>
        financeBasketRow({
            ...settledBase,
            kind: 'weekly',
            stockLines: [],
            returnLines: [],
            weeklyLines: [weeklyLine],
            totalCents: 600,
        }),
    'weekly-late': () =>
        financeBasketRow({
            ...basketBase,
            kind: 'weekly',
            late: true,
            stockLines: [],
            returnLines: [],
            weeklyLines: [weeklyLine],
            totalCents: 600,
        }),
    'long-name': () =>
        financeBasketRow({
            ...basketBase,
            householdName: longHousehold,
            stockLines: [{ ...oil(), name: longHousehold }],
        }),
    'unbroken-name': () =>
        financeBasketRow({
            ...basketBase,
            householdName: unbrokenName,
            stockLines: [{ ...oil(), name: unbrokenName }],
        }),
    negative: () => financeBasketRow({ ...basketBase, balanceCents: 500 }),
    'large-amount': () =>
        financeBasketRow({
            ...basketBase,
            stockLines: [
                {
                    ...oil(),
                    unitPriceCents: 61728394,
                    amountCents: 123456789,
                },
            ],
            returnLines: [],
            totalCents: 123456789,
            balanceCents: -123456789,
        }),
};
const basketProps = () => {
    const row = basketRows[state];
    if (!row) throw new Error(`Unknown basket state: ${state}`);

    return {
        basket: row(),
        containerBalance: 3,
        stockProducts: [
            {
                id: 'stock-2',
                producerId: 'producer-1',
                name: 'Mel de farigola',
                unit: 'pot',
                price: '6.50',
                variable: false,
                containersPerUnit: null,
                active: true,
                available: '12.000',
            },
        ],
        returnItems: [],
    };
};
// Household detail (T55, T56). States: default (S31), active-members, inactive, one-member, zero, long-name; move-busy and
// move-refused answer the move from its dialog; rename-saved and rename-refused answer the inline rename (T57).
const member = (
    accountId: string,
    name: string,
    over: Record<string, unknown> = {},
) => ({
    accountId,
    name,
    email: `${accountId}@example.test`,
    invitationPending: false,
    invitationExpired: false,
    invitationExpiresAt: null,
    ...over,
});
const anna = member('anna', 'Anna Puig');
const expiredMember = member('marta', 'Marta Puig', {
    invitationPending: true,
    invitationExpired: true,
    invitationExpiresAt: '2026-11-01T12:00:00Z',
});
const householdProps = () => {
    const long = state === 'long-name';
    const unbroken = state === 'unbroken-name';
    const name = long ? longHousehold : unbroken ? unbrokenName : 'Can Puig';
    const members: Record<string, ReturnType<typeof member>[]> = {
        default: [anna, expiredMember],
        'deactivate-refused': [anna, expiredMember],
        'move-busy': [anna, expiredMember],
        'move-refused': [anna, expiredMember],
        'rename-saved': [anna, expiredMember],
        'rename-refused': [anna, expiredMember],
        'active-members': [anna, member('pau', 'Pau Puig')],
        inactive: [],
        'one-member': [anna],
        zero: [anna],
        'unbroken-name': [member('anna', unbrokenName), expiredMember],
        'long-name': [
            member('anna', longHousehold),
            // No break point: only `overflow-wrap` keeps it inside its row and dialog.
            {
                ...expiredMember,
                email: 'martapuigdelavalldeleshortesidelganxettradicional@exemple.test',
            },
        ],
    };
    if (!members[state]) throw new Error(`Unknown household state: ${state}`);

    return {
        household: {
            id: 'household-1',
            name,
            active: state !== 'inactive',
            members: members[state],
        },
        otherHouseholds:
            state === 'one-member'
                ? []
                : [
                      {
                          id: 'household-2',
                          name: 'Família Soler',
                          active: true,
                          memberCount: 2,
                      },
                  ],
        deactivationWarning: {
            householdId: 'household-1',
            householdName: name,
            balanceCents: state === 'zero' ? 0 : 4250,
            openBaskets:
                state === 'zero'
                    ? []
                    : [
                          {
                              basketId: 'basket-1',
                              date: '2026-11-12',
                              status: 'validated',
                          },
                      ],
        },
    };
};
// Cycle detail (T54). States: open (S35), closed, cancelled, nobody (nobody ordered), zero-pending, long-name.
const cycleParticipant = (
    producerId: string,
    producerName: string,
    over: Record<string, unknown> = {},
) => ({
    producerId,
    producerName,
    participating: true,
    cutoff: '2026-11-04T20:00:00+01:00',
    open: false,
    sent: false,
    canSendManually: true,
    ...over,
});
const producerOrder = (producerId: string, producerName: string) => ({
    producerId,
    producerName,
    products: [
        {
            productId: `${producerId}-bread`,
            name: 'Pa de pagès',
            unit: 'peça',
            quantity: '7.000',
            households: [
                {
                    householdId: 'household-1',
                    householdName: 'Família Soler',
                    quantity: '4.000',
                },
                {
                    householdId: 'household-2',
                    householdName: 'Família Puig',
                    quantity: '3.000',
                },
            ],
        },
    ],
});
// Every prop follows `current`, as one reload of the real page does.
const cycleProps = (current = state) => {
    const known = [
        'open',
        'closed',
        'cancelled',
        'nobody',
        'zero-pending',
        'long-name',
    ];
    if (!known.includes(current))
        throw new Error(`Unknown cycle state: ${current}`);
    const bakery = current === 'long-name' ? longHousehold : 'Forn de Pa';
    const cancelled = current === 'cancelled';
    const closed = current === 'closed';
    const empty = cancelled || current === 'nobody';
    const pending = current === 'zero-pending' || cancelled ? 0 : 2;
    // Nothing is left to send by hand once the cycle is closed or cancelled.
    const over = cancelled || closed ? { canSendManually: false } : {};

    return {
        cycle: {
            id: 'cycle-1',
            pickupDate: '2026-11-07',
            cancelled,
            closed,
            settled: closed,
            participants: [
                cycleParticipant('baker', bakery, over),
                cycleParticipant('honey', 'Mel de Muntanya', over),
            ],
        },
        summary: {
            cycleId: 'cycle-1',
            pickupDate: '2026-11-07',
            cancelled,
            // `dairy` has orders but takes no part any more: a card without «Manage».
            producers: empty
                ? []
                : [
                      producerOrder('baker', bakery),
                      producerOrder('dairy', 'Formatges de la Vall'),
                  ],
        },
        containers: {
            total: empty ? 0 : 5,
            households: empty
                ? []
                : [
                      {
                          householdId: 'household-1',
                          householdName: 'Família Soler',
                          count: 3,
                          balance: -1,
                      },
                  ],
        },
        pendingCollections: {
            count: pending,
            href: pending === 0 ? null : '/finance/baskets?pending=1',
        },
    };
};
// Wallet statement (T58). Only a Manager gets `householdReturnHref`; Finance reads the forms without it and a member
// (no staff role) reads their own wallet with no household and no forms, as HouseholdWalletController sends them.
const statementMovement = (
    id: string,
    type: string,
    amount: string,
    over: Record<string, unknown> = {},
) => ({
    id,
    type,
    amount,
    occurredAt: '2026-11-12 10:00',
    note: null,
    cycleId: null,
    basketId: null,
    sourceMovementId: null,
    authorName: 'Maria Soler',
    ...over,
});
const statementProps = () => {
    const staff = roles.includes('manager') || roles.includes('finance');

    return {
        wallet: {
            balance: '13.05',
            movements: [
                statementMovement('charge-1', 'charge', '-6.95', {
                    basketId: 'basket-1',
                    note: 'Cistella setmanal',
                }),
                statementMovement('top-up-1', 'top_up', '20.00', {
                    note: 'Ingrés',
                }),
            ],
        },
        household: staff ? { id: 'household-1', name: 'Can Puig' } : null,
        ...(staff
            ? {
                  canManageReceipts: true,
                  householdReturnHref: roles.includes('manager')
                      ? '/manage/households/household-1'
                      : undefined,
                  receiptAction:
                      '/finance/households/household-1/wallet/top-ups',
                  correctionAction:
                      '/finance/households/household-1/wallet/corrections',
                  correctionId: 'correction-1',
              }
            : {}),
    };
};
const pageUrls: Record<string, string> = {
    'Wallet/Statement': '/finance/households/household-1/wallet',
    'Finance/Baskets/Show': '/finance/baskets/basket-1',
    'Manage/Households/Show': '/manage/households/household-1',
    'Manage/Cycles/Show': '/manage/cycles/cycle-1',
};
const pageProps = (): Record<string, unknown> => {
    if (pageName === 'Finance/Baskets/Show') return basketProps();
    if (pageName === 'Manage/Households/Show') return householdProps();
    if (pageName === 'Manage/Cycles/Show') return cycleProps();
    if (pageName === 'Wallet/Statement') return statementProps();

    return {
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
    };
};

const page = {
    component: pageName,
    url: pageUrls[pageName] ?? '/receptions/cycle-1/producer-1',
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
        ...pageProps(),
    },
};

// The writes the fixture answers differently: the cancelled cycle (T54), the deactivated household, or for
// `deactivate-refused` the same active one with the refusal (T55), and the unlinked member or refused move (T56).
// Anything else gets the page as loaded. Every write is recorded on the body for the manifest to read.
const answer = (url: string, method: string) => {
    if (url.endsWith('/household?_method=DELETE')) {
        const { household } = householdProps();
        const members = household.members.filter(
            (item) => !url.includes(`/accounts/${item.accountId}/`),
        );

        return {
            ...page,
            props: { ...page.props, household: { ...household, members } },
        };
    }
    if (state === 'move-refused' && url.endsWith('/household?_method=PUT')) {
        return {
            ...page,
            props: {
                ...page.props,
                errors: { household_id: 'Tria una llar activa.' },
            },
        };
    }
    if (url.endsWith('/households/household-1?_method=PUT')) {
        const { household } = householdProps();
        const props =
            state === 'rename-refused'
                ? { errors: { name: 'Aquest nom ja existeix.' } }
                : { household: { ...household, name: 'Can Roca' } };

        return { ...page, props: { ...page.props, ...props } };
    }
    if (method === 'post' && url.endsWith('/cycles/cycle-1/cancel')) {
        return {
            ...page,
            props: { ...page.props, ...cycleProps('cancelled') },
        };
    }
    if (method !== 'post' || !url.endsWith('/deactivate')) return page;
    if (state === 'deactivate-refused') {
        return {
            ...page,
            props: { ...page.props, errors: { domain: 'Refused' } },
        };
    }
    const { household } = householdProps();

    return {
        ...page,
        props: {
            ...page.props,
            household: { ...household, active: false, members: [] },
        },
    };
};

http.setClient({
    request: async (config: {
        url: string;
        method?: string;
        data?: unknown;
    }) => {
        const method = (config.method ?? 'get').toLowerCase();
        document.body.dataset.evRequest = `${method} ${config.url} ${JSON.stringify(config.data ?? {})}`;
        if (state === 'move-busy') return new Promise<never>(() => {});

        return {
            status: 200,
            data: JSON.stringify(answer(config.url, method)),
            headers: { 'x-inertia': 'true' },
        };
    },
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
