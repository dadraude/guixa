// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { defineComponent, h } from 'vue';
import { installTranslations } from '@/lib/i18n';
import Availability from './Availability.vue';

type VisitOptions = {
    onError: (messages: Record<string, string>) => void;
    onFinish: () => Promise<void>;
};

const posts = vi.hoisted(() => [] as [string, unknown, VisitOptions][]);

vi.mock('@inertiajs/vue3', () => ({
    Head: () => null,
    Link: defineComponent({
        setup:
            (_, { attrs, slots }) =>
            () =>
                h('a', attrs, slots.default?.()),
    }),
    router: {
        post: (url: string, data: unknown, options: VisitOptions) =>
            posts.push([url, data, options]),
    },
}));

const producer = { id: 'producer-1', name: 'Q', active: true };
const cycle = (canChange: boolean, cycleId = 'cycle-1') => ({
    cycleId,
    pickupDate: cycleId === 'cycle-1' ? '2026-11-14' : '2026-11-21',
    canChange,
    products: [
        { productId: 'p-1', name: 'Tomàquet', unit: 'kg', available: true },
        { productId: 'p-2', name: 'Bròquil', unit: 'kg', available: false },
    ],
});
const twoCycles = () => [cycle(true), cycle(true, 'cycle-2')];

const mounted: { unmount: () => void }[] = [];

beforeEach(() => posts.splice(0));
afterEach(() => mounted.splice(0).forEach((wrapper) => wrapper.unmount()));

async function render(
    cycles: ReturnType<typeof cycle>[],
    active: boolean = true,
) {
    const wrapper = mount(Availability, {
        props: { producer: { ...producer, active }, cycles },
        attachTo: document.body,
        global: { plugins: [installTranslations] },
    });
    mounted.push(wrapper);
    await flushPromises();
    return wrapper;
}

type Page = Awaited<ReturnType<typeof render>>;

const row = (page: Page, cycleId: string, productId = 'p-1') =>
    page.get(
        `[data-test="cycle-${cycleId}"] [data-test="product-${productId}"]`,
    );
const toggle = (page: Page, cycleId: string, productId = 'p-1') =>
    row(page, cycleId, productId).get<HTMLInputElement>(
        `[data-test="toggle-${productId}"]`,
    );
const url = (cycleId: string, productId: string, available: 0 | 1) =>
    `/catalogue/producers/producer-1/cycles/${cycleId}/products/${productId}/availability?_method=PUT&available=${available}`;

async function finish(index: number, messages?: Record<string, string>) {
    const [, , options] = posts[index];
    if (messages) options.onError(messages);
    await options.onFinish();
    await flushPromises();
}

describe('Producer availability in the Catàleg area', () => {
    it('sends one update for the toggled producer, cycle and product, and only that row waits (S40)', async () => {
        const page = await render(twoCycles());

        await toggle(page, 'cycle-2').trigger('click');

        expect(posts.map(([sent]) => sent)).toEqual([url('cycle-2', 'p-1', 0)]);
        expect(toggle(page, 'cycle-2').element.disabled).toBe(true);
        expect(toggle(page, 'cycle-2').element.checked).toBe(true);
        expect(row(page, 'cycle-2').text()).toContain('S’està desant…');
        expect(row(page, 'cycle-2').get('form').attributes('aria-busy')).toBe(
            'true',
        );
        expect(toggle(page, 'cycle-1').element.disabled).toBe(false);
        expect(toggle(page, 'cycle-2', 'p-2').element.disabled).toBe(false);
    });

    it('names each switch after its product and collection, with a written and checked state (R45)', async () => {
        const page = await render(twoCycles());

        expect(toggle(page, 'cycle-1').attributes('aria-label')).toMatch(
            /^Disponible: Tomàquet, Recollida .*14/,
        );
        expect(toggle(page, 'cycle-2').attributes('aria-label')).toMatch(/21/);
        expect(toggle(page, 'cycle-1').element.checked).toBe(true);
        expect(toggle(page, 'cycle-1', 'p-2').element.checked).toBe(false);
        expect(
            row(page, 'cycle-1', 'p-2')
                .get('[data-test="availability"]')
                .text(),
        ).toBe('No disponible');
        expect(
            row(page, 'cycle-1').get('input[type="hidden"]').element,
        ).toMatchObject({ name: 'available', value: '0' });
    });

    it('puts the label before the switch on wide screens, so switches line up across rows', async () => {
        const page = await render(twoCycles());

        expect(
            row(page, 'cycle-1').get('.pilot-status-switch').classes(),
        ).toContain('sm:flex-row-reverse');
    });

    it('keeps the confirmed value and announces a local error on refusal, then retries (R46)', async () => {
        const page = await render(twoCycles());

        await toggle(page, 'cycle-1').trigger('click');
        await finish(0, { domain: 'La comanda ja s’ha enviat.' });

        expect(toggle(page, 'cycle-1').element.checked).toBe(true);
        expect(toggle(page, 'cycle-1').element.disabled).toBe(false);
        expect(row(page, 'cycle-1').get('[role="alert"]').text()).toBe(
            'La comanda ja s’ha enviat.',
        );
        expect(row(page, 'cycle-2').find('[role="alert"]').exists()).toBe(
            false,
        );

        await toggle(page, 'cycle-1').trigger('click');

        expect(posts.map(([sent]) => sent)).toEqual([
            url('cycle-1', 'p-1', 0),
            url('cycle-1', 'p-1', 0),
        ]);
        expect(row(page, 'cycle-1').find('[role="alert"]').exists()).toBe(
            false,
        );
    });

    it('keeps the refusal visible when the reload shows the order already sent', async () => {
        const page = await render(twoCycles());
        await toggle(page, 'cycle-1').trigger('click');

        await page.setProps({ cycles: [cycle(false), cycle(true, 'cycle-2')] });
        await finish(0, { domain: 'La comanda ja s’ha enviat.' });

        expect(row(page, 'cycle-1').find('input').exists()).toBe(false);
        expect(row(page, 'cycle-1').get('[role="alert"]').text()).toBe(
            'La comanda ja s’ha enviat.',
        );
    });

    it('holds a second update until the first answers, so responses cannot cross', async () => {
        const page = await render(twoCycles());
        const reloaded = (first: boolean, second: boolean) =>
            [first, second].map((available, index) => {
                const reload = cycle(true, `cycle-${index + 1}`);
                reload.products[0].available = available;
                return reload;
            });
        const checked = () =>
            ['cycle-1', 'cycle-2'].map(
                (cycleId) => toggle(page, cycleId).element.checked,
            );

        await toggle(page, 'cycle-1').trigger('click');
        await toggle(page, 'cycle-2').trigger('click');

        expect(posts).toHaveLength(1);
        expect(toggle(page, 'cycle-2').element.disabled).toBe(true);

        await page.setProps({ cycles: reloaded(false, true) });
        await finish(0);

        expect(checked()).toEqual([false, true]);
        expect(posts.map(([sent]) => sent)).toEqual([
            url('cycle-1', 'p-1', 0),
            url('cycle-2', 'p-1', 0),
        ]);
        expect(toggle(page, 'cycle-1').element.disabled).toBe(false);

        await page.setProps({ cycles: reloaded(false, false) });
        await finish(1);

        expect(checked()).toEqual([false, false]);
    });

    it('offers a switch per product that sends the inverse of its availability (S13)', async () => {
        const page = await render([cycle(true)]);

        await toggle(page, 'cycle-1', 'p-2').trigger('click');

        expect(posts.map(([sent]) => sent)).toEqual([url('cycle-1', 'p-2', 1)]);
        expect(
            page.get('a[href="/catalogue/producers/producer-1/products"]'),
        ).toBeTruthy();
    });

    it('shows no switch once the order is sent, only the state (R3c)', async () => {
        const page = await render([cycle(false)]);

        expect(page.text()).toContain('No disponible');
        expect(page.find('input').exists()).toBe(false);
        expect(page.find('form').exists()).toBe(false);
    });

    it('marks a deactivated producer and shows no cycle totals or actions (R5, D9)', async () => {
        const page = await render([cycle(true)], false);

        expect(page.get('[data-test="producer-deactivated"]').text()).toContain(
            'Desactivat',
        );
        expect(page.html()).not.toMatch(/total|quantity/i);
    });

    it('tells there is nothing to change when no cycle is open', async () => {
        const page = await render([]);

        expect(page.find('[data-test="no-cycles"]').exists()).toBe(true);
    });
});
