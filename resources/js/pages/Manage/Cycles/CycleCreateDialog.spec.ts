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
        emits: ['finish', 'error'],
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

// jsdom treats the mocked dialog as closed, so read the step's own v-show instead of isVisible().
const dateStepShown = (wrapper: ReturnType<typeof mountDialog>) =>
    wrapper.get('#pickup-date').element.closest('[style*="display: none"]') ===
    null;

function mountDialog(
    props: {
        open?: boolean;
        opening?: App.Http.CycleOpeningRow | null;
        loadFailed?: boolean;
    } = {},
) {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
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

    // R4a/S99 (T92): the phone sheet rules apply only to this dialog, through the class and the footer hook the stylesheet reads.
    it('marks the dialog and its footer for the phone bottom sheet (S99)', () => {
        const wrapper = mountDialog();

        expect(wrapper.get('dialog').classes()).toContain(
            'cycle-opening-dialog',
        );
        expect(
            wrapper.get('[data-test="next-step"]').element.parentElement
                ?.classList,
        ).toContain('cycle-opening-footer');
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

        await box('roll').setValue(false);
        await box('cake').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        expect(wrapper.find('[data-test="open-cycle"]').exists()).toBe(true);
        expect(data().getAll('producer_ids[]')).toEqual(['baker']);
        expect(data().getAll('excluded_product_ids[]')).toEqual(['roll']);
        expect(data().getAll('included_product_ids[]')).toEqual(['cake']);
    });

    it('filters the producer step by name or id and selects all or none whatever the search (R4a, S97)', async () => {
        const wrapper = mountDialog();
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        const shown = () =>
            wrapper
                .findAll('[data-test^="product-"]')
                .map((box) => box.attributes('data-test'));
        const search = wrapper.get<HTMLInputElement>('#cycle-product-search');

        await search.setValue('panet');
        expect(shown()).toEqual(['product-roll']);
        await search.setValue('bread');
        expect(shown()).toEqual(['product-bread']);

        const status = wrapper.get('[data-test="products-search-status"]');
        expect(status.text()).toBe('');
        await search.setValue('zzz');
        expect(shown()).toEqual([]);
        expect(status.text()).toBe(
            'No hi ha productes que coincideixin amb la cerca.',
        );
        expect(status.attributes('role')).toBe('status');

        await wrapper.get('[data-test="select-no-products"]').trigger('click');
        await wrapper.get('[data-test="select-all-products"]').trigger('click');
        await search.setValue('');
        const checked = () =>
            wrapper
                .findAll<HTMLInputElement>('[data-test^="product-"]')
                .map((box) => box.element.checked);
        expect(checked()).toEqual([true, false, true]);
    });

    it('reseeds a removed producer from its preselection and resets on reopen (S98)', async () => {
        const wrapper = mountDialog();
        const baker = wrapper.get<HTMLInputElement>('input[value="baker"]');
        await baker.setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        await wrapper.get('[data-test="product-cake"]').setValue(true);
        await wrapper.get('[data-test="product-roll"]').setValue(false);
        await wrapper.get('#cycle-product-search').setValue('pa');
        await wrapper.get('[data-test="previous-step"]').trigger('click');
        await baker.setValue(false);
        await baker.setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        expect(
            wrapper.get<HTMLInputElement>('#cycle-product-search').element
                .value,
        ).toBe('');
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
        await wrapper.setProps({ open: true });
        await wrapper.setProps({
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

    it('starts with the preselected producers selected and their products seeded from the snapshot, once (S96)', async () => {
        const reference: App.Http.CycleOpeningRow = {
            ...opening,
            referenceCycleId: 'earlier',
            producers: [
                { ...opening.producers[0], preselected: true },
                {
                    id: 'grower',
                    name: 'Hort',
                    preselected: true,
                    products: [
                        {
                            id: 'tomato',
                            name: 'Tomàquet',
                            unit: 'kg',
                            active: true,
                            selected: false,
                            new: false,
                        },
                        {
                            id: 'leek',
                            name: 'Porro',
                            unit: 'kg',
                            active: true,
                            selected: true,
                            new: false,
                        },
                    ],
                },
                { ...opening.producers[1], preselected: false },
            ],
        };
        const wrapper = mountDialog({ opening: undefined });
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        await wrapper.setProps({ opening: reference });
        const checked = () =>
            wrapper
                .findAll<HTMLInputElement>('fieldset input[type="checkbox"]')
                .map((box) => box.element.checked);
        expect(checked()).toEqual([true, true, false]);
        expect(data().getAll('producer_ids[]')).toEqual(['baker', 'grower']);
        expect(data().getAll('excluded_product_ids[]')).toEqual(['tomato']);

        await wrapper.get('input[value="grower"]').setValue(false);
        await wrapper.setProps({ opening: { ...reference } });
        expect(checked()).toEqual([true, false, false]);
    });

    it('keeps the summary and the posted ids when the redirect after a server error drops the opening (S95)', async () => {
        const wrapper = mountDialog();
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        await wrapper.get('[data-test="product-cake"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        const before = wrapper.get('[data-test="summary-baker"]').text();

        form.errors = { domain: 'No s’ha pogut obrir el cicle.' };
        await wrapper.setProps({ opening: undefined });

        expect(wrapper.get('[data-test="summary-baker"]').text()).toBe(before);
        expect(wrapper.find('[data-test="summary-empty"]').exists()).toBe(
            false,
        );
        expect(data().getAll('producer_ids[]')).toEqual(['baker']);
        expect(data().getAll('included_product_ids[]')).toEqual(['cake']);
    });

    it('starts every opening from the snapshot its reload delivers, never from the one the page still holds (A7)', async () => {
        const fresh: App.Http.CycleOpeningRow = {
            ...opening,
            producers: [
                { ...opening.producers[0], preselected: true },
                opening.producers[1],
            ],
        };
        const wrapper = mountDialog();
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        await wrapper.setProps({ open: false });
        await wrapper.setProps({ open: true });
        expect(wrapper.get('[data-test="opening-status"]').text()).toContain(
            'S’està preparant',
        );
        expect(
            wrapper.get('[data-test="next-step"]').attributes('disabled'),
        ).toBeDefined();

        await wrapper.setProps({ opening: fresh });
        expect(
            wrapper
                .findAll<HTMLInputElement>('fieldset input[type="checkbox"]')
                .map((box) => box.element.checked),
        ).toEqual([true, false]);
        expect(data().getAll('producer_ids[]')).toEqual(['baker']);

        await wrapper.setProps({ open: false });
        await wrapper.setProps({ open: true, loadFailed: true });
        expect(wrapper.get('[role="alert"]').text()).toContain(
            'No s’ha pogut preparar',
        );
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

    it('waits for the opening in a live status before it offers a next step', async () => {
        const wrapper = mountDialog({ opening: undefined });
        const status = wrapper.get('[data-test="opening-status"]');
        expect(status.attributes('role')).toBe('status');
        expect(status.text()).toContain('S’està preparant');
        expect(
            wrapper.get('[data-test="next-step"]').attributes('disabled'),
        ).toBeDefined();
        await wrapper.setProps({ opening });
        expect(wrapper.get('[data-test="opening-status"]').element).toBe(
            status.element,
        );
        expect(status.text()).toContain('Pas 1 de 2');
        expect(
            wrapper.get('[data-test="next-step"]').attributes('disabled'),
        ).toBeUndefined();
    });

    it('says when the opening could not be loaded', () => {
        const wrapper = mountDialog({ opening: undefined, loadFailed: true });

        expect(wrapper.get('[role="alert"]').text()).toContain(
            'No s’ha pogut preparar',
        );
    });

    it('moves focus to the new step heading, and Enter on the date steps forward', async () => {
        const wrapper = mountDialog();
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('#pickup-date').trigger('keydown', { key: 'Enter' });
        await nextTick();
        expect(document.activeElement?.textContent).toContain('Forn');
        await wrapper.get('[data-test="next-step"]').trigger('click');
        await nextTick();
        expect(document.activeElement?.textContent).toContain('Resum');
        await wrapper.get('[data-test="edit-date"]').trigger('click');
        await nextTick();
        expect(document.activeElement?.textContent).toContain(
            'Data i productors',
        );
    });

    it('returns to the date step when the server rejects the date', async () => {
        const wrapper = mountDialog();
        await wrapper.get('[data-test="next-step"]').trigger('click');
        expect(wrapper.find('[data-test="summary-empty"]').exists()).toBe(true);
        wrapper
            .getComponent({ name: 'Form' })
            .vm.$emit('error', { pickup_date: 'Data incorrecta.' });
        await nextTick();

        expect(dateStepShown(wrapper)).toBe(true);
        expect(wrapper.find('[data-test="summary-empty"]').exists()).toBe(
            false,
        );
    });

    it('leaves the focus on the alert when the date error also returns to the date step', async () => {
        form.errors = { pickup_date: 'Data incorrecta.' };
        const wrapper = mountDialog({ open: false, opening: undefined });
        await wrapper.setProps({ open: true });
        await wrapper.setProps({ opening });
        await wrapper.get('[data-test="next-step"]').trigger('click');
        wrapper.get<HTMLElement>('[role="alert"]').element.scrollIntoView =
            vi.fn();
        const formComponent = wrapper.getComponent({ name: 'Form' });
        formComponent.vm.$emit('error', form.errors);
        formComponent.vm.$emit('finish');
        await nextTick();
        await nextTick();

        expect(document.activeElement).toBe(
            wrapper.get('[role="alert"]').element,
        );
    });

    it('says when a selected producer has nothing chosen for the cycle', async () => {
        const wrapper = mountDialog();
        await wrapper.get('input[value="baker"]').setValue(true);
        await wrapper.get('[data-test="next-step"]').trigger('click');
        for (const id of ['bread', 'roll'])
            await wrapper.get(`[data-test="product-${id}"]`).setValue(false);
        await wrapper.get('[data-test="next-step"]').trigger('click');

        expect(wrapper.get('[data-test="summary-baker"]').text()).toContain(
            'No hi ha cap producte seleccionat',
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

    it('asks for the weekday and permanence on the date step, holds the summary until both are answered and shows them read-only', async () => {
        const wrapper = mountDialog({
            opening: { ...opening, weekday: null, suggestedPickupDate: null },
        });
        const data = () =>
            new FormData(
                wrapper.get<HTMLFormElement>('form:not([method="dialog"])')
                    .element,
            );
        const next = () => wrapper.get('[data-test="next-step"]');
        expect(wrapper.find('#cycle-weekday').exists()).toBe(true);
        expect(next().attributes('disabled')).toBeDefined();
        await wrapper.get('#pickup-date').setValue('2026-12-03');
        expect(next().attributes('disabled')).toBeDefined();
        await wrapper.get('input[name="permanent"][value="1"]').setValue(true);
        expect(next().attributes('disabled')).toBeUndefined();

        await next().trigger('click');
        expect(wrapper.get('[data-test="summary-weekday"]').text()).toContain(
            'Dilluns',
        );
        expect(wrapper.get('[data-test="summary-weekday"]').text()).toContain(
            'Sí, per a la cooperativa',
        );
        expect(data().get('pickup_weekday')).toBe('1');
        expect(data().get('permanent')).toBe('1');
        await wrapper.get('[data-test="edit-date"]').trigger('click');
        expect(dateStepShown(wrapper)).toBe(true);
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
        const wrapper = mountDialog({ open: false, opening: undefined });
        await wrapper.setProps({ open: true });
        await wrapper.setProps({ opening });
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
