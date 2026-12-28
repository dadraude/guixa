import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import type { DefineComponent } from 'vue';
import { initializeTheme } from '@/composables/useAppearance';
import AppLayout from '@/layouts/AppLayout.vue';
import { installTranslations } from '@/lib/i18n';
import AvailabilityDialog from './signed-in-availability-dialog.vue';

/*
 * The availability row inside a dialog, with the real layout and Inertia router; only the HTTP client is mocked, so
 * this shows presentation and interaction, never persistence or authorization. `state` picks the server's answer.
 */
const fixtureUrl = window.location.href;
const query = new URLSearchParams(window.location.search);
const state = query.get('state') ?? 'default';
localStorage.setItem('appearance', query.get('mode') ?? 'light');
initializeTheme();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const cycle = {
    cycleId: 'cycle-1',
    pickupDate: '2026-11-14',
    canChange: true,
    products: [
        {
            productId: 'p-1',
            name:
                state === 'long'
                    ? 'Tomàquet de pera de collita tardana cultivat a la vall sense tractaments'
                    : 'Tomàquet',
            unit: 'kg',
            available: true,
        },
        { productId: 'p-2', name: 'Bròquil', unit: 'kg', available: false },
    ],
};
const page = {
    component: 'Catalogue/Producers/Availability',
    url: '/catalogue/producers/producer-1/availability',
    version: 'availability-dialog',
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
        producerId: 'producer-1',
        cycle,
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
            const productId = url.pathname.match(/products\/([^/]+)/)?.[1];
            const product = cycle.products.find(
                (item) => item.productId === productId,
            );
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
    resolve: () => AvailabilityDialog as unknown as DefineComponent,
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
