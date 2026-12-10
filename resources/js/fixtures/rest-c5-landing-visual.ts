import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import { defineComponent, h, type DefineComponent } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import AppSidebarLayout from '@/layouts/app/AppSidebarLayout.vue';
import { initializeTheme } from '@/composables/useAppearance';
import { initializeFlashToast } from '@/lib/flashToast';
import { installTranslations } from '@/lib/i18n';

/*
 * Deterministic review fixture for checkpoint C5 (spec 005, slices 3-7): the dashboard per role. The real Inertia app,
 * layouts and page run with fixed props. It proves presentation only, never the dashboard's data or authorization (004).
 * Query: `role` (member, producer, manager, multi), `state` (default, variant-off, caught-up, no-context, read-failed, long, busy).
 */
const query = new URLSearchParams(window.location.search);
const fixtureUrl = window.location.href;
const role = query.get('role') ?? 'member';
const state = query.get('state') ?? 'default';
const components = import.meta.glob('../pages/Dashboard.vue', {
    eager: true,
}) as Record<string, { default: DefineComponent }>;

const mode = query.get('mode');
localStorage.setItem(
    'appearance',
    mode === 'light' || mode === 'dark' ? mode : 'system',
);
initializeTheme();
initializeFlashToast();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const account = {
    id: 'account-1',
    name: 'Maria Soler',
    email: 'maria@example.test',
    avatar: '',
    email_verified_at: '2026-10-01T12:00:00Z',
    created_at: '2026-10-01T12:00:00Z',
    updated_at: '2026-10-01T12:00:00Z',
};
const areas: Record<string, { role: string; label: string; href: string }> = {
    member: { role: 'member', label: 'Llar', href: '/orders' },
    producer: {
        role: 'producer',
        label: 'Productor',
        href: '/producer/products',
    },
    manager: { role: 'manager', label: 'Gestió', href: '/manage/cycles' },
};
const rolesFor = role === 'multi' ? ['member', 'producer', 'manager'] : [role];
const long = state === 'long';
const attention = [
    {
        key: 'send-1',
        action: 'send_order',
        cycleId: 'cycle-1',
        scheduledDate: '2026-12-12',
        count: 2,
        href: '/manage/cycles',
        producerName: long
            ? 'Cooperativa agrícola de productors i productores de la vall alta'
            : 'Cal Pere',
        allocationDifferenceCount: 0,
    },
    {
        key: 'receive-1',
        action: 'check_delivery_and_allocations',
        cycleId: 'cycle-1',
        scheduledDate: '2026-12-12',
        count: 14,
        href: '/receptions',
        producerName: 'Hort del Ter',
        allocationDifferenceCount: 3,
    },
];
const opportunities = [
    {
        key: 'order-1',
        kind: 'member_order',
        scheduledDate: '2026-12-12',
        href: '/orders',
        cutoffs: [{ producerName: 'Cal Pere', closesAt: '2026-12-10 20:00' }],
    },
    {
        key: 'summary-1',
        kind: 'producer_summary',
        scheduledDate: '2026-12-12',
        href: '/producer/cycle-summary',
        cutoffs: [],
    },
];
const populated = !['caught-up', 'no-context', 'read-failed'].includes(state);
const buildPage = () => ({
    component: 'Dashboard',
    url: '/dashboard',
    version: 'rest-c5-landing',
    props: {
        name: 'Guixa',
        locale: 'ca',
        errors: {},
        auth: { user: account, roles: rolesFor },
        roleAreas: rolesFor.map((name) => areas[name]),
        sidebarOpen: true,
        roles: rolesFor,
        isManager: rolesFor.includes('manager'),
        isMember: rolesFor.includes('member'),
        readFailed: state === 'read-failed',
        attention: populated ? attention : [],
        opportunities: populated ? opportunities : [],
        lastUpdatedAt: '2026-12-01T10:00:00Z',
        can: {
            showCaughtUp: state === 'caught-up',
            showNoContext: state === 'no-context',
        },
        areaShortcuts:
            rolesFor.length > 1 ? rolesFor.map((name) => areas[name]) : [],
    },
});

// Busy: the refresh request never answers, so the page stays in its updating state.
http.setClient({ request: () => new Promise(() => {}) });

const initialPage = document.createElement('script');
initialPage.type = 'application/json';
initialPage.dataset.page = 'app';
initialPage.textContent = JSON.stringify(buildPage());
document.body.append(initialPage);

const sleep = (ms: number) =>
    new Promise((resolve) => window.setTimeout(resolve, ms));
const set = (key: string, value: string) =>
    document.body.setAttribute(`data-ev-${key}`, value);
// Colour transitions must finish before a value is recorded.
const settle = async () => {
    await sleep(50);
    for (let attempt = 0; attempt < 40; attempt++) {
        const running = document
            .getAnimations()
            .filter(
                (animation) =>
                    animation.playState === 'running' &&
                    Number.isFinite(
                        animation.effect?.getComputedTiming().endTime,
                    ),
            );
        if (running.length === 0) return;
        await Promise.allSettled(
            running.map((animation) => animation.finished),
        );
        await sleep(25);
    }
};

// What the page's tokens resolve to inside the shell and what its panel and shortcut buttons paint.
const paint = (
    selector: string,
    property: 'backgroundColor' | 'fontFamily' | 'color',
) => {
    const element = document.querySelector<HTMLElement>(selector);
    return element ? getComputedStyle(element)[property] : 'none';
};
const recordIdentity = () => {
    const shell = document.querySelector<HTMLElement>('#main-content')!;
    const probe = document.createElement('span');
    probe.style.color = 'var(--primary)';
    probe.style.backgroundColor = 'var(--background)';
    shell.append(probe);
    const resolved = getComputedStyle(probe);
    set('primary', resolved.color);
    set('background', resolved.backgroundColor);
    probe.remove();
    set('card', paint('.pilot-layout-panel', 'backgroundColor'));
    set('shortcut', paint('.manager-button', 'backgroundColor'));
    set('font', getComputedStyle(shell).fontFamily);
    set('landing', String(!!document.querySelector('.landing')));
};

// `variant-off`: the app shell as it renders without an admission row, with the pilot theme and no variant.
const RevertedAppLayout = defineComponent({
    inheritAttrs: false,
    setup:
        (_, { attrs, slots }) =>
        () =>
            h(AppSidebarLayout, { ...attrs, pilotTheme: true }, slots),
});

void createInertiaApp({
    resolve: () => components['../pages/Dashboard.vue'].default,
    layout: () => (state === 'variant-off' ? RevertedAppLayout : AppLayout),
    withApp: (app, { page: initial }) => {
        installTranslations(app, initial.props.locale);
    },
    progress: false,
}).then(async () => {
    await settle();
    try {
        if (state === 'busy')
            document
                .querySelector<HTMLButtonElement>(
                    '[data-test="refresh-button"]',
                )!
                .click();
        await settle();
        recordIdentity();
    } catch (error) {
        set('error', String(error));
    }
    document.body.dataset.visualReady = state;
    const restore = () =>
        window.history.replaceState(window.history.state, '', fixtureUrl);
    restore();
    window.setTimeout(restore, 100);
});
