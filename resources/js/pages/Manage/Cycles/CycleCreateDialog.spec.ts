// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { installTranslations } from '@/lib/i18n';
import CycleCreateDialog from './CycleCreateDialog.vue';

const form = vi.hoisted(() => ({
    errors: {} as Record<string, string>,
    processing: false,
}));

vi.mock('@inertiajs/vue3', () => ({
    Form: defineComponent({
        name: 'Form',
        emits: ['finish'],
        setup:
            (_, { slots }) =>
            () =>
                h('form', slots.default?.(form)),
    }),
}));

const producers: App.Http.ProducerOptionRow[] = [
    {
        id: 'baker',
        name: 'Forn',
        products: [
            { id: 'cake', name: 'Coca de sucre', unit: 'peça', active: false },
            { id: 'bread', name: 'Pa de pagès', unit: 'peça', active: true },
            { id: 'roll', name: 'Panet', unit: 'peça', active: true },
        ],
    },
    {
        id: 'dairy',
        name: 'Formatges',
        products: [
            { id: 'goat', name: 'Formatge de cabra', unit: 'kg', active: true },
        ],
    },
];

function mountDialog(
    props: {
        open?: boolean;
        producers?: typeof producers;
        pickupWeekday?: number | null;
    } = {},
) {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    return mount(CycleCreateDialog, {
        props: {
            open: true,
            returnFocusTo: null,
            producers,
            pickupWeekday: 4,
            suggestedPickupDate: '2026-11-12',
            ...props,
        },
        attachTo: document.body,
        global: { plugins: [{ install: installTranslations }] },
    });
}

// R21/R22/R26/S22 (T27): the create dialog reads as text, offers the weekday only while the cooperative has none, and
// keeps the submit action disabled while the request runs. Escape and focus return are the NativeDialog's (NativeDialog.spec.ts) and the manifest's.
describe('cycle create dialog', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        form.errors = {};
        form.processing = false;
    });

    it('lists every producer as a labelled checkbox and no weekday once the weekday is set', () => {
        const wrapper = mountDialog();

        const labels = wrapper
            .findAll('input[name="producer_ids[]"]')
            .map((box) => box.element.closest('label')?.textContent?.trim());
        expect(labels).toEqual(['Forn', 'Formatges']);
        expect(wrapper.find('#pickup-date').exists()).toBe(true);
        expect(wrapper.find('#cycle-weekday').exists()).toBe(false);
        expect(wrapper.find('input[name="permanent"]').exists()).toBe(false);
    });

    it('prefills the suggested pickup and submits only the exceptions to the weekly defaults (S94)', async () => {
        const wrapper = mountDialog();
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        const baker = wrapper.get<HTMLInputElement>('input[value="baker"]');
        expect(data().get('pickup_date')).toBe('2026-11-12');
        expect(wrapper.find('[data-test="product-bread"]').exists()).toBe(
            false,
        );
        await baker.setValue(true);
        const bread = wrapper.get<HTMLInputElement>(
            '[data-test="product-bread"]',
        );
        const cake = wrapper.get<HTMLInputElement>(
            '[data-test="product-cake"]',
        );
        expect(bread.element.checked).toBe(true);
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-roll"]').element
                .checked,
        ).toBe(true);
        expect(cake.element.checked).toBe(false);
        expect(cake.element.closest('label')?.textContent).toContain(
            'Inactiu al catàleg',
        );
        expect(data().getAll('producer_ids[]')).toEqual(['baker']);
        expect(data().getAll('excluded_product_ids[]')).toEqual([]);
        expect(data().getAll('included_product_ids[]')).toEqual([]);

        await bread.setValue(false);
        await cake.setValue(true);
        expect(data().getAll('excluded_product_ids[]')).toEqual(['bread']);
        expect(data().getAll('included_product_ids[]')).toEqual(['cake']);
        await wrapper.get('[data-test="toggle-producers"]').trigger('click');
        expect(data().getAll('producer_ids[]')).toEqual(['baker', 'dairy']);
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-goat"]').element
                .checked,
        ).toBe(true);
        expect(data().getAll('included_product_ids[]')).toEqual(['cake']);
        await wrapper.get('[data-test="restore-products"]').trigger('click');
        expect(data().getAll('excluded_product_ids[]')).toEqual([]);
        expect(data().getAll('included_product_ids[]')).toEqual([]);
        expect(bread.element.checked).toBe(true);
        expect(cake.element.checked).toBe(false);
        await wrapper.get('[data-test="toggle-producers"]').trigger('click');
        expect(data().getAll('producer_ids[]')).toEqual([]);
    });

    it('drops removed producers and resets choices and date when the dialog is reopened', async () => {
        const wrapper = mountDialog();
        const baker = wrapper.get<HTMLInputElement>('input[value="baker"]');
        await baker.setValue(true);
        await wrapper.get('[data-test="product-cake"]').setValue(true);
        await wrapper.get('[data-test="product-roll"]').setValue(false);
        await baker.setValue(false);
        expect(wrapper.findAll('input[type="hidden"]')).toHaveLength(0);
        await baker.setValue(true);
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-cake"]').element
                .checked,
        ).toBe(false);
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-roll"]').element
                .checked,
        ).toBe(true);
        await wrapper.get('#pickup-date').setValue('2026-12-03');
        await wrapper.setProps({ open: false });
        await wrapper.setProps({
            open: true,
            suggestedPickupDate: '2026-11-19',
        });
        expect(
            wrapper.get<HTMLInputElement>('#pickup-date').element.value,
        ).toBe('2026-11-19');
        expect(
            wrapper.get<HTMLInputElement>('input[value="baker"]').element
                .checked,
        ).toBe(false);
        expect(wrapper.find('[data-test="product-cake"]').exists()).toBe(false);
    });

    it('makes an empty weekly catalogue explicit and shows indexed product errors', async () => {
        form.errors = { 'excluded_product_ids.0': 'Revisa el producte.' };
        const wrapper = mountDialog({
            producers: [{ id: 'empty', name: 'Hort', products: [] }],
        });
        await wrapper.get('input[value="empty"]').setValue(true);
        expect(wrapper.text()).toContain(
            'Aquest productor no té productes setmanals.',
        );
        expect(wrapper.text()).toContain('Revisa el producte.');
        expect(wrapper.get('[data-test="open-cycle"]').text()).toBe(
            'Inicia el cicle',
        );
    });

    it('filters a long offer without losing or submitting the search as a selection', async () => {
        const products = Array.from({ length: 12 }, (_, id) => ({
            id: String(id),
            name: id === 0 ? 'Préssec' : 'Poma ' + id,
            unit: 'kg',
            active: true,
        }));
        const wrapper = mountDialog({
            open: false,
            producers: [{ id: 'fruit', name: 'Hort', products }],
        });
        await wrapper.setProps({ open: true });
        await wrapper.get('input[value="fruit"]').setValue(true);
        await wrapper.get('[data-test="product-1"]').setValue(false);
        wrapper.get<HTMLDetailsElement>('details').element.open = false;
        const search = wrapper.get('input[type="search"]');
        await search.setValue('pressec');
        expect(wrapper.get<HTMLDetailsElement>('details').element.open).toBe(
            true,
        );
        expect(wrapper.get('[data-test="product-0"]').isVisible()).toBe(true);
        expect(wrapper.find('[data-test="product-1"]').exists()).toBe(false);
        await search.setValue('tomàquet');
        expect(wrapper.text()).toContain(
            'No hi ha productes que coincideixin amb la cerca.',
        );
        const data = new FormData(
            wrapper.get<HTMLFormElement>('form:not([method="dialog"])').element,
        );
        expect(data.getAll('excluded_product_ids[]')).toEqual(['1']);
        await search.setValue('');
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-1"]').element
                .checked,
        ).toBe(false);
    });

    it('asks for the weekday and whether it is permanent while the cooperative has none', () => {
        const wrapper = mountDialog({ pickupWeekday: null });

        expect(wrapper.find('#cycle-weekday').exists()).toBe(true);
        expect(wrapper.findAll('input[name="permanent"]')).toHaveLength(2);
    });

    it('says in text that there are no active producers', () => {
        const wrapper = mountDialog({ producers: [] });

        expect(wrapper.text()).toContain('No hi ha productors actius.');
        expect(wrapper.find('input[name="producer_ids[]"]').exists()).toBe(
            false,
        );
    });

    it('disables the submit action only while the request runs', () => {
        const idle = mountDialog();
        const idleSubmit = idle.get('[data-test="open-cycle"]');
        expect(idleSubmit.attributes('disabled')).toBeUndefined();
        idle.unmount();

        form.processing = true;
        const busy = mountDialog();
        expect(
            busy.get('[data-test="open-cycle"]').attributes('disabled'),
        ).toBeDefined();
    });

    it('brings validation errors into view and keeps the selected products', async () => {
        form.errors = {
            domain: 'No s’ha pogut obrir el cicle.',
            pickup_date: 'El camp data és obligatori.',
            'included_product_ids.0': 'Producte incorrecte.',
        };
        const wrapper = mountDialog({ open: false });
        await wrapper.setProps({ open: true });
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="product-cake"]').setValue(true);
        const alert = wrapper.get<HTMLElement>('[role="alert"]').element;
        const scroll = vi.fn();
        alert.scrollIntoView = scroll;
        wrapper.getComponent({ name: 'Form' }).vm.$emit('finish');
        await nextTick();

        expect(alert.textContent).toContain('No s’ha pogut obrir el cicle.');
        expect(alert.textContent).toContain('El camp data és obligatori.');
        expect(alert.textContent).toContain('Producte incorrecte.');
        expect(document.activeElement).toBe(alert);
        expect(scroll).toHaveBeenCalled();
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-cake"]').element
                .checked,
        ).toBe(true);
    });
});
