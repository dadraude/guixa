// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { flushPromises, mount } from '@vue/test-utils';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import CycleManageDialog from './CycleManageDialog.vue';
import Show from './Show.vue';

vi.mock('@inertiajs/vue3', () => ({
    Head: () => null,
    Form: defineComponent({
        setup:
            (_, { slots }) =>
            () =>
                h('form', slots.default?.({ errors: {}, processing: false })),
    }),
    Link: defineComponent({
        setup:
            (_, { slots }) =>
            () =>
                h('a', slots.default?.()),
    }),
}));

const participant = (producerId: string, producerName: string, over = {}) => ({
    producerId,
    producerName,
    participating: true,
    cutoff: null,
    open: true,
    sent: false,
    canSendManually: false,
    ...over,
});

const cycleRow = (over = {}) => ({
    id: 'cycle',
    pickupDate: '2026-11-05',
    cancelled: false,
    closed: false,
    settled: false,
    participants: [
        participant('baker', 'Baker', { canSendManually: true }),
        participant('dairy', 'Dairy', { participating: false }),
        participant('honey', 'Honey'),
    ],
    ...over,
});

const ordered = (producerId: string, producerName: string) => ({
    producerId,
    producerName,
    products: [],
});

// `baker` takes part and has orders, `dairy` has orders but no longer takes part, `honey` takes part without orders.
const pageProps = (over: Record<string, unknown> = {}) => ({
    cycle: cycleRow(),
    summary: {
        cycleId: 'cycle',
        pickupDate: '2026-11-05',
        cancelled: false,
        producers: [ordered('baker', 'Baker'), ordered('dairy', 'Dairy')],
    },
    containers: { total: 0, households: [] },
    pendingCollections: { count: 0, href: null },
    ...over,
});

let wrapper: ReturnType<typeof mountPage> | null = null;

function mountPage(over: Record<string, unknown> = {}) {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
        this.dispatchEvent(new Event('close'));
    };

    return mount(Show, {
        props: pageProps(over),
        attachTo: document.body,
        global: { plugins: [{ install: installTranslations }] },
    });
}

afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
});

const figure = (key: string) => wrapper!.get(`[data-test="figure-${key}"]`);

describe('Cycle detail entry points (R32.4, R35, S35)', () => {
    it('opens the cycle-level dialog from «Manage cycle», the header primary of an open cycle', async () => {
        wrapper = mountPage();
        const opener = wrapper.get('[data-test="manage-cycle"]');
        expect(wrapper.get('[data-test="cycle-status"]').text()).toBe('Obert');

        await opener.trigger('click');

        expect(wrapper.findComponent(CycleManageDialog).props()).toMatchObject({
            open: true,
            cycle: cycleRow(),
            participant: null,
            returnFocusTo: opener.element,
        });
    });

    it('offers «Manage» only on the card of a producer that takes part and has orders', async () => {
        wrapper = mountPage();
        expect(wrapper.find('[data-test="producer-honey"]').exists()).toBe(
            false,
        );
        expect(wrapper.find('[data-test="manage-dairy"]').exists()).toBe(false);
        const opener = wrapper.get('[data-test="manage-baker"]');
        expect(opener.attributes('aria-label')).toContain('Gestiona Baker · ');

        await opener.trigger('click');

        expect(wrapper.findComponent(CycleManageDialog).props()).toMatchObject({
            open: true,
            participant: cycleRow().participants[0],
            returnFocusTo: opener.element,
        });
    });

    it.each([
        ['closed', 'Tancat'],
        ['cancelled', 'Cancel·lades'],
    ])('renders neither entry point for a %s cycle', (state, label) => {
        wrapper = mountPage({ cycle: cycleRow({ [state]: true }) });

        expect(wrapper.get('[data-test="cycle-status"]').text()).toBe(label);
        expect(wrapper.find('[data-test="manage-cycle"]').exists()).toBe(false);
        expect(wrapper.find('[data-test="manage-baker"]').exists()).toBe(false);
    });

    it('moves focus to the title when the reload after an action removed the opener (D30)', async () => {
        wrapper = mountPage();
        await wrapper.get('[data-test="manage-cycle"]').trigger('click');
        await flushPromises();

        await wrapper.setProps({ cycle: cycleRow({ cancelled: true }) });
        wrapper.findComponent(CycleManageDialog).vm.$emit('close');
        await flushPromises();

        expect(document.activeElement).toBe(wrapper.get('h1').element);
    });

    it('keeps the focus on «Manage» when the reload after «Close now» keeps the opener (D30)', async () => {
        wrapper = mountPage();
        const opener = wrapper.get<HTMLElement>('[data-test="manage-baker"]');
        await opener.trigger('click');
        await flushPromises();
        // A modal dialog holds the focus until it closes.
        wrapper.get<HTMLElement>('dialog button').element.focus();

        await wrapper.setProps({
            cycle: cycleRow({
                participants: [participant('baker', 'Baker', { open: false })],
            }),
        });
        wrapper.get<HTMLDialogElement>('dialog').element.close();
        await flushPromises();

        expect(document.activeElement).toBe(opener.element);
    });
});

describe('Cycle detail figures (R33)', () => {
    it('counts producers with orders and containers, zero included, with no pending link', () => {
        wrapper = mountPage();

        expect(figure('producers').text()).toContain('2');
        expect(figure('containers').text()).toContain('0');
        expect(figure('pending-collections').text()).toContain('0');
        expect(figure('pending-collections').find('a').exists()).toBe(false);
    });

    it('shows a cancelled cycle its notice and no figures', () => {
        wrapper = mountPage({
            cycle: cycleRow({ cancelled: true }),
            summary: {
                cycleId: 'cycle',
                pickupDate: '2026-11-05',
                cancelled: true,
                producers: [],
            },
        });

        expect(wrapper.find('[data-test="cancelled-notice"]').exists()).toBe(
            true,
        );
        expect(wrapper.find('[data-test^="figure-"]').exists()).toBe(false);
    });
});

describe('Cycle container summary', () => {
    it('shows each household its accumulated balance to return, negative included (R18a, S92)', async () => {
        const app = createSSRApp(Show, {
            cycle: cycleRow({ participants: [] }),
            summary: {
                cycleId: 'cycle',
                pickupDate: '2026-11-05',
                cancelled: false,
                producers: [],
            },
            containers: {
                total: 3,
                households: [
                    {
                        householdId: 'h',
                        householdName: 'Household H',
                        count: 2,
                        balance: -2,
                    },
                    {
                        householdId: 'k',
                        householdName: 'Household K',
                        count: 1,
                        balance: 5,
                    },
                ],
            },
            pendingCollections: {
                count: 2,
                href: '/finance/baskets?pending=1',
            },
        });
        installTranslations(app);

        const html = await renderToString(app);

        expect(html).toMatch(
            /data-test="container-balance-h"[^>]*>Envasos per retornar: −2</,
        );
        expect(html).toMatch(
            /aria-label="Recollides pendents: 2" data-test="pending-collections"[^>]*>2</,
        );
        expect(html).toMatch(
            /data-test="container-balance-k"[^>]*>Envasos per retornar: 5</,
        );
    });
});
