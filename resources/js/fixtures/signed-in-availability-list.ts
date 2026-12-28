import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import type { DefineComponent } from 'vue';
import { initializeTheme } from '@/composables/useAppearance';
import AppLayout from '@/layouts/AppLayout.vue';
import { installTranslations } from '@/lib/i18n';
import Availability from '@/pages/Catalogue/Producers/Availability.vue';

/*
 * The availability list with the real layout, page and Inertia router; only the HTTP client is mocked, so this shows
 * presentation and interaction, never persistence or authorization. `state` picks the data and the server's answer.
 */
const fixtureUrl = window.location.href;
const query = new URLSearchParams(window.location.search);
const state = query.get('state') ?? 'default';
localStorage.setItem('appearance', query.get('mode') ?? 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const longName =
    'Tomàquet de pera de collita tardana cultivat a la vall sense tractaments';
const cycle = (cycleId: string, pickupDate: string, canChange: boolean) => ({
    cycleId,
    pickupDate,
    canChange,
    products: [
        {
            productId: 'p-1',
            name: state === 'long' ? longName : 'Tomàquet',
            unit: 'kg',
            available: true,
        },
        { productId: 'p-2', name: 'Bròquil', unit: 'kg', available: false },
    ],
});
const page = {
    component: 'Catalogue/Producers/Availability',
    url: '/catalogue/producers/producer-1/availability',
    version: 'availability-list',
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
        producer: {
            id: 'producer-1',
            name: 'Hort de la Vall',
            active: state !== 'inactive',
        },
        cycles:
            state === 'empty'
                ? []
                : [
                      cycle('cycle-1', '2026-11-14', state !== 'sent'),
                      cycle('cycle-2', '2026-11-21', state !== 'sent'),
                  ],
    },
};

http.setClient({
    request: async (config: { url: string }) => {
        const url = new URL(config.url, window.location.origin);
        document.body.dataset.sent = [
            document.body.dataset.sent,
            url.pathname + url.search,
        ]
            .filter(Boolean)
            .join(' ');
        if (state === 'pending') return new Promise<never>(() => {});
        // Long enough to render the disabled switch, which drops focus in a real browser.
        await new Promise((resolve) => window.setTimeout(resolve, 50));

        const errors =
            state === 'refused'
                ? { domain: 'La comanda d’aquest productor ja s’ha enviat.' }
                : {};
        if (state !== 'refused') {
            const [, cycleId, productId] =
                url.pathname.match(/cycles\/([^/]+)\/products\/([^/]+)/) ?? [];
            const product = page.props.cycles
                .find((item) => item.cycleId === cycleId)
                ?.products.find((item) => item.productId === productId);
            if (product)
                product.available = url.searchParams.get('available') === '1';
        }

        return {
            status: 200,
            data: JSON.stringify({ ...page, props: { ...page.props, errors } }),
            headers: { 'x-inertia': 'true' },
        };
    },
});

const script = document.createElement('script');
script.type = 'application/json';
script.dataset.page = 'app';
script.textContent = JSON.stringify(page);
document.body.append(script);

void createInertiaApp({
    resolve: () => Availability as unknown as DefineComponent,
    layout: () => AppLayout,
    withApp: (app) => installTranslations(app, 'ca'),
}).then(() => {
    // The router replaces the address with the page's URL; the runner waits for the fixture's own.
    const restore = () =>
        window.history.replaceState(window.history.state, '', fixtureUrl);
    restore();
    window.setTimeout(() => {
        restore();
        document.body.dataset.visualReady = 'true';
    }, 100);
});
