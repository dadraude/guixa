// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { installTranslations } from '@/lib/i18n';
import CycleAddProducerDialog from './CycleAddProducerDialog.vue';

const form = vi.hoisted(() => ({
    errors: {} as Record<string, string>,
    processing: false,
}));

vi.mock('@inertiajs/vue3', () => ({
    Form: defineComponent({
        name: 'Form',
        emits: ['finish', 'error', 'success'],
        setup:
            (_, { slots }) =>
            () =>
                h('form', slots.default?.(form)),
    }),
}));

const product = (id: string, name: string, extra = {}) => ({
    id,
    name,
    unit: 'peça',
    active: true,
    selected: true,
    new: false,
    ...extra,
});
// What PrepareParticipant gives for a producer that took part in the latest other cycle (R4a).
const products = [
    product('rye', 'Pa de sègol'),
    product('seeds', 'Pa de pipes', { selected: false, new: true }),
    product('cake', 'Coca', { active: false, selected: false }),
];

function mountDialog(props: { products?: typeof products | null } = {}) {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
    };
    return mount(CycleAddProducerDialog, {
        props: {
            open: true,
            returnFocusTo: null,
            cycle: { id: 'cycle' } as App.Http.CycleRow,
            producer: { id: 'baker', name: 'Forn', products: [] },
            products,
            ...props,
        },
        attachTo: document.body,
        global: { plugins: [{ install: installTranslations }] },
    });
}
const checked = (wrapper: ReturnType<typeof mountDialog>, id: string) =>
    (wrapper.get(`[data-test="product-${id}"]`).element as HTMLInputElement)
        .checked;
const posted = (wrapper: ReturnType<typeof mountDialog>, name: string) =>
    wrapper
        .findAll(`input[name="${name}"]`)
        .map((input) => (input.element as HTMLInputElement).value);

// R4a/S96 (T91): a producer added later goes through the same producer step, preselected from the latest other
// cycle, without the date and summary steps.
describe('cycle add-producer dialog', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        form.errors = {};
        form.processing = false;
    });

    it('starts on the producer step with the left-out product unchecked and later products marked new', async () => {
        const wrapper = mountDialog();
        await nextTick();

        expect(wrapper.find('#pickup-date').exists()).toBe(false);
        expect(wrapper.get('#cycle-producer-title').text()).toBe('Forn');
        expect(checked(wrapper, 'rye')).toBe(true);
        expect(checked(wrapper, 'seeds')).toBe(false);
        expect(checked(wrapper, 'cake')).toBe(false);
        expect(
            wrapper.get('[data-test="product-seeds"]').element.closest('label')
                ?.textContent,
        ).toContain('Nou');
        expect(
            wrapper.find('[data-test="product-rye"]').element.closest('label')
                ?.textContent,
        ).not.toContain('Nou');
    });

    // T94: the phone rules in app.css (scroll padding, sticky producer name, wrapped footer) key on these two hooks.
    it('carries the hooks the phone rules style: the dialog class and the footer around its actions', async () => {
        const wrapper = mountDialog();
        await nextTick();

        expect(wrapper.get('dialog').classes()).toContain(
            'add-producer-dialog',
        );
        expect(
            wrapper.get('[data-test="confirm-add-producer"]').element
                .parentElement?.classList,
        ).toContain('cycle-opening-footer');
    });

    it('posts the checked set as exceptions to the weekly products', async () => {
        const wrapper = mountDialog();
        await nextTick();
        expect(posted(wrapper, 'excluded_product_ids[]')).toEqual(['seeds']);
        expect(posted(wrapper, 'included_product_ids[]')).toEqual([]);

        await wrapper.get('[data-test="product-rye"]').setValue(false);
        await wrapper.get('[data-test="product-seeds"]').setValue(true);
        await wrapper.get('[data-test="product-cake"]').setValue(true);

        expect(posted(wrapper, 'excluded_product_ids[]')).toEqual(['rye']);
        expect(posted(wrapper, 'included_product_ids[]')).toEqual(['cake']);
    });

    it('starts clean when it reopens, for another producer or the same one again: its own preselection and no search or choices carried over (R4a)', async () => {
        const wrapper = mountDialog();
        await nextTick();
        await wrapper.get('[data-test="product-rye"]').setValue(false);
        await wrapper.get('#cycle-product-search').setValue('pipes');
        expect(posted(wrapper, 'excluded_product_ids[]')).toEqual([
            'rye',
            'seeds',
        ]);

        await wrapper.setProps({ open: false, products: null });
        const cheese = [
            product('goat', 'Formatge de cabra'),
            product('cow', 'Formatge de vaca', { selected: false, new: true }),
        ];
        await wrapper.setProps({
            open: true,
            producer: { id: 'dairy', name: 'Formatges', products: [] },
            products: null,
        });
        await wrapper.setProps({ products: cheese });
        await nextTick();

        expect(wrapper.get('#cycle-producer-title').text()).toBe('Formatges');
        expect(
            (wrapper.get('#cycle-product-search').element as HTMLInputElement)
                .value,
        ).toBe('');
        expect(checked(wrapper, 'goat')).toBe(true);
        expect(checked(wrapper, 'cow')).toBe(false);
        expect(posted(wrapper, 'excluded_product_ids[]')).toEqual(['cow']);
        expect(posted(wrapper, 'included_product_ids[]')).toEqual([]);

        // Back to the first producer: the search and the unticked rye from the first time are gone.
        await wrapper.setProps({ open: false, products: null });
        await wrapper.setProps({
            open: true,
            producer: { id: 'baker', name: 'Forn', products: [] },
            products: null,
        });
        await wrapper.setProps({ products });
        await nextTick();

        expect(wrapper.get('#cycle-producer-title').text()).toBe('Forn');
        expect(
            (wrapper.get('#cycle-product-search').element as HTMLInputElement)
                .value,
        ).toBe('');
        expect(checked(wrapper, 'rye')).toBe(true);
        expect(posted(wrapper, 'excluded_product_ids[]')).toEqual(['seeds']);
    });

    it('shows loading, then the failure, and does not allow confirming before the products arrive', async () => {
        const wrapper = mountDialog({ products: null });
        expect(
            wrapper.get('[data-test="add-producer-status"]').text(),
        ).toContain('S’està preparant');
        expect(
            wrapper
                .get('[data-test="confirm-add-producer"]')
                .attributes('disabled'),
        ).toBeDefined();

        await wrapper.setProps({ loadFailed: true });
        expect(wrapper.get('[role="alert"]').text()).toContain(
            'No s’ha pogut preparar',
        );

        await wrapper.setProps({ loadFailed: false, products });
        expect(
            wrapper
                .get('[data-test="confirm-add-producer"]')
                .attributes('disabled'),
        ).toBeUndefined();
    });

    it('lists the domain error of a refused add in an alert and keeps submit blocked while processing', async () => {
        form.errors = { domain: 'El cicle ja està liquidat.' };
        form.processing = true;
        const wrapper = mountDialog();
        await nextTick();

        expect(wrapper.get('#add-producer-errors').text()).toContain(
            'El cicle ja està liquidat.',
        );
        expect(
            wrapper
                .get('[data-test="confirm-add-producer"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
