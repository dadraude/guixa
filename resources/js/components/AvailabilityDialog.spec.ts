// @vitest-environment jsdom
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { installTranslations } from '@/lib/i18n';
import AvailabilityDialog from '../fixtures/signed-in-availability-dialog.vue';

type VisitOptions = {
    onError: (messages: Record<string, string>) => void;
    onFinish: () => Promise<void>;
};

const posts = vi.hoisted(() => [] as [string, unknown, VisitOptions][]);

vi.mock('@inertiajs/vue3', () => ({
    router: {
        post: (url: string, data: unknown, options: VisitOptions) =>
            posts.push([url, data, options]),
    },
}));

const cycle = (first = true, second = false) => ({
    cycleId: 'cycle-1',
    pickupDate: '2026-11-14',
    canChange: true,
    products: [
        { productId: 'p-1', name: 'Tomàquet', unit: 'kg', available: first },
        { productId: 'p-2', name: 'Bròquil', unit: 'kg', available: second },
    ],
});

const mounted: { unmount: () => void }[] = [];

beforeEach(() => posts.splice(0));
afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount());
    document.body.innerHTML = '';
});

async function render() {
    const wrapper = mount(AvailabilityDialog, {
        props: { producerId: 'producer-1', cycle: cycle() },
        attachTo: document.body,
        global: { plugins: [installTranslations] },
    });
    mounted.push(wrapper);
    await flushPromises();
    return wrapper;
}

// The dialog is portalled to the body, outside the wrapper.
const body = () => new DOMWrapper(document.body);
const dialog = () => body().find('[role="dialog"]');
const toggle = (productId: string) =>
    body().get<HTMLInputElement>(`[data-test="toggle-${productId}"]`).element;

async function open() {
    await body().get('[data-test="open-availability"]').trigger('click');
    await flushPromises();
}

async function press(productId: string) {
    toggle(productId).click();
    await flushPromises();
}

async function closeWithEscape() {
    await dialog().trigger('keydown', { key: 'Escape' });
    await flushPromises();
    expect(dialog().exists()).toBe(false);
}

async function finish(index: number, messages?: Record<string, string>) {
    const [, , options] = posts[index];
    if (messages) options.onError(messages);
    await options.onFinish();
    await flushPromises();
}

describe('Availability switches in a dialog', () => {
    it('keeps a save that is pending at close and shows the confirmed value on reopening', async () => {
        const page = await render();
        await open();
        await press('p-1');
        await press('p-2');
        await closeWithEscape();

        await open();
        expect(toggle('p-1').disabled).toBe(true);
        expect(toggle('p-2').disabled).toBe(true);
        await closeWithEscape();

        await page.setProps({ cycle: cycle(false, false) });
        await finish(0);
        await page.setProps({ cycle: cycle(false, true) });
        await finish(1);

        expect(posts).toHaveLength(2);
        await open();
        expect(toggle('p-1').checked).toBe(false);
        expect(toggle('p-2').checked).toBe(true);
        expect(toggle('p-1').disabled).toBe(false);
    });

    it('shows a refusal that arrives after closing and allows a retry', async () => {
        await render();
        await open();
        await press('p-1');
        await closeWithEscape();
        await finish(0, { domain: 'La comanda ja s’ha enviat.' });

        await open();
        expect(toggle('p-1').checked).toBe(true);
        expect(body().get('[role="alert"]').text()).toBe(
            'La comanda ja s’ha enviat.',
        );

        await press('p-1');

        expect(posts).toHaveLength(2);
        expect(posts[1][0]).toBe(posts[0][0]);
        expect(body().find('[role="alert"]').exists()).toBe(false);
    });

    it('names the collection and explains immediate saving, with no second Save', async () => {
        await render();
        await open();

        const described = (attribute: string) =>
            document.getElementById(dialog().attributes(attribute)!)!
                .textContent;
        expect(described('aria-labelledby')).toMatch(/Recollida .*14/);
        expect(described('aria-describedby')).toContain('es desa a l’instant');
        expect(dialog().findAll('button')).toHaveLength(1);

        await dialog().get('button').trigger('click');
        await flushPromises();
        expect(dialog().exists()).toBe(false);
    });
});
