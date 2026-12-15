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

const opening: App.Http.CycleOpeningRow = {
    referenceCycleId: null,
    suggestedPickupDate: '2026-11-12',
    weekday: 4,
    producers: [
        {
            id: 'baker',
            name: 'Forn',
            preselected: false,
            products: [
                {
                    id: 'bread',
                    name: 'Pa de pagès',
                    unit: 'peça',
                    active: true,
                    selected: true,
                    new: false,
                },
                {
                    id: 'cake',
                    name: 'Coca de sucre',
                    unit: 'peça',
                    active: false,
                    selected: false,
                    new: false,
                },
                {
                    id: 'roll',
                    name: 'Panet',
                    unit: 'peça',
                    active: true,
                    selected: true,
                    new: false,
                },
            ],
        },
        {
            id: 'dairy',
            name: 'Formatges',
            preselected: false,
            products: [
                {
                    id: 'goat',
                    name: 'Formatge de cabra',
                    unit: 'kg',
                    active: true,
                    selected: true,
                    new: false,
                },
            ],
        },
    ],
};

function mountDialog(
    props: {
        open?: boolean;
        opening?: App.Http.CycleOpeningRow | null;
    } = {},
) {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    return mount(CycleCreateDialog, {
        props: {
            open: true,
            returnFocusTo: null,
            opening,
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
            .findAll('fieldset input[type="checkbox"]')
            .map((box) => box.element.closest('label')?.textContent?.trim());
        expect(labels).toEqual(['Forn', 'Formatges']);
        expect(wrapper.find('#pickup-date').exists()).toBe(true);
        expect(wrapper.find('#cycle-weekday').exists()).toBe(false);
        expect(wrapper.find('input[name="permanent"]').exists()).toBe(false);
    });

    it('baker step starts from the preselection, confirm posts the derived exclusions (S94, S96)', async () => {
        const wrapper = mountDialog({ opening });
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        expect(data().get('pickup_date')).toBe('2026-11-12');
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');

        const box = (id: string) =>
            wrapper.get<HTMLInputElement>(`[data-test="product-${id}"]`);
        expect(box('bread').element.checked).toBe(true);
        expect(box('roll').element.checked).toBe(true);
        expect(box('cake').element.checked).toBe(false);
        expect(box('cake').element.closest('label')?.textContent).toContain(
            'Inactiu al catàleg',
        );
        expect(wrapper.find('[data-test="product-flour"]').exists()).toBe(
            false,
        );

        await box('roll').setValue(false);
        await box('cake').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        expect(wrapper.find('[data-test="open-cycle"]').exists()).toBe(true);
        expect(data().getAll('producer_ids[]')).toEqual(['baker']);
        expect(data().getAll('excluded_product_ids[]')).toEqual(['roll']);
        expect(data().getAll('included_product_ids[]')).toEqual(['cake']);
    });

    it('reseeds a removed producer from its preselection and resets on reopen (S98)', async () => {
        const wrapper = mountDialog();
        const baker = wrapper.get<HTMLInputElement>('input[value="baker"]');
        await baker.setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        await wrapper.get('[data-test="product-cake"]').setValue(true);
        await wrapper.get('[data-test="product-roll"]').setValue(false);
        await wrapper.get('[data-test="previous-step"]').trigger('click');
        await baker.setValue(false);
        await baker.setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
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
            opening: { ...opening, suggestedPickupDate: '2026-11-19' },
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
            opening: {
                ...opening,
                producers: [
                    {
                        id: 'empty',
                        name: 'Hort',
                        preselected: false,
                        products: [],
                    },
                ],
            },
        });
        await wrapper.get('input[value="empty"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        expect(wrapper.text()).toContain(
            'Aquest productor no té productes setmanals.',
        );
        expect(wrapper.text()).toContain('Revisa el producte.');
        await wrapper.get('[data-test="next-step"]').trigger('click');
        expect(wrapper.get('[data-test="open-cycle"]').text()).toBe(
            'Inicia el cicle',
        );
    });

    it('keeps earlier choices when the date changes and a producer is dropped, and posts exactly the summary (S98)', async () => {
        const wrapper = mountDialog();
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        const click = (test: string) =>
            wrapper.get(`[data-test="${test}"]`).trigger('click');
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('input[value="dairy"]').setValue(true);
        await click('next-step');
        await wrapper.get('[data-test="product-cake"]').setValue(true);
        await click('next-step');
        await click('next-step');
        for (let back = 0; back < 3; back++) await click('previous-step');
        await wrapper.get('#pickup-date').setValue('2026-12-03');
        await wrapper.get('input[value="dairy"]').setValue(false);
        await click('next-step');
        await click('next-step');

        const summary = wrapper.get('[data-test="summary-baker"]').text();
        expect(summary).toContain('Pa de pagès');
        expect(summary).toContain('Panet');
        expect(summary).toContain('Coca de sucre');
        expect(wrapper.find('[data-test="summary-dairy"]').exists()).toBe(
            false,
        );
        expect(wrapper.get('[data-test="summary-date"]').text()).toContain(
            '2026-12-03',
        );
        expect(data().get('pickup_date')).toBe('2026-12-03');
        expect(data().getAll('producer_ids[]')).toEqual(['baker']);
        expect(data().getAll('included_product_ids[]')).toEqual(['cake']);
        expect(data().getAll('excluded_product_ids[]')).toEqual([]);
    });

    it('confirms an empty cycle when no producer is selected (R12a)', async () => {
        const wrapper = mountDialog();
        await wrapper.get('[data-test="next-step"]').trigger('click');

        expect(wrapper.get('[data-test="summary-empty"]').text()).toContain(
            'sense productors',
        );
        expect(
            wrapper.get('[data-test="open-cycle"]').attributes('disabled'),
        ).toBeUndefined();
        const data = new FormData(
            wrapper.get<HTMLFormElement>('form:not([method="dialog"])').element,
        );
        expect(data.getAll('producer_ids[]')).toEqual([]);
    });

    it('opens nothing when the manager cancels at any step', async () => {
        const wrapper = mountDialog();
        const submitted = vi.fn();
        wrapper
            .get('form:not([method="dialog"])')
            .element.addEventListener('submit', submitted);
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        await wrapper.get('[data-test="cancel-opening"]').trigger('click');

        expect(wrapper.emitted('close')).toHaveLength(1);
        expect(submitted).not.toHaveBeenCalled();
    });

    it('waits for the opening before it offers a next step', async () => {
        const wrapper = mountDialog({ opening: undefined });
        expect(wrapper.find('[data-test="opening-loading"]').exists()).toBe(
            true,
        );
        expect(
            wrapper.get('[data-test="next-step"]').attributes('disabled'),
        ).toBeDefined();
        await wrapper.setProps({ opening });
        expect(wrapper.find('[data-test="opening-loading"]').exists()).toBe(
            false,
        );
        expect(
            wrapper.get('[data-test="next-step"]').attributes('disabled'),
        ).toBeUndefined();
        expect(wrapper.findAll('fieldset input[type="checkbox"]')).toHaveLength(
            2,
        );
    });

    it('marks a new product with a badge next to the inactive marker', async () => {
        const wrapper = mountDialog({
            opening: {
                ...opening,
                producers: [
                    {
                        ...opening.producers[0],
                        products: [
                            {
                                id: 'scone',
                                name: 'Scone',
                                unit: 'peça',
                                active: true,
                                selected: true,
                                new: true,
                            },
                        ],
                    },
                ],
            },
        });
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');

        expect(
            wrapper.get('[data-test="product-scone"]').element.closest('label')
                ?.textContent,
        ).toContain('Nou');
    });

    it('asks for the weekday and whether it is permanent while the cooperative has none', () => {
        const wrapper = mountDialog({ opening: { ...opening, weekday: null } });

        expect(wrapper.find('#cycle-weekday').exists()).toBe(true);
        expect(wrapper.findAll('input[name="permanent"]')).toHaveLength(2);
    });

    it('says in text that there are no active producers', () => {
        const wrapper = mountDialog({ opening: { ...opening, producers: [] } });

        expect(wrapper.text()).toContain('No hi ha productors actius.');
        expect(wrapper.find('fieldset input').exists()).toBe(false);
    });

    it('disables the submit action only while the request runs', async () => {
        const idle = mountDialog();
        await idle.get('[data-test="next-step"]').trigger('click');
        const idleSubmit = idle.get('[data-test="open-cycle"]');
        expect(idleSubmit.attributes('disabled')).toBeUndefined();
        idle.unmount();

        form.processing = true;
        const busy = mountDialog();
        await busy.get('[data-test="next-step"]').trigger('click');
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
        await wrapper.get('[data-test="next-step"]').trigger('click');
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
        expect(wrapper.emitted('close')).toBeUndefined();
        expect(
            wrapper.get<HTMLInputElement>('[data-test="product-cake"]').element
                .checked,
        ).toBe(true);
    });
});
