// @vitest-environment jsdom
import { enableAutoUnmount, mount } from '@vue/test-utils';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { defineComponent, h, nextTick } from 'vue';
import FormSelect from '@/components/FormSelect.vue';
import { installTranslations } from '@/lib/i18n';
import Manager from '@/pages/Manage/Producers/Index.vue';
import Catalogue from './Index.vue';
import Products from './Products.vue';

const post = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/vue3', () => ({
    Head: () => null,
    Link: defineComponent({
        props: ['href'],
        setup:
            (props, { slots }) =>
            () =>
                h(
                    'a',
                    { href: props.href.url ?? props.href },
                    slots.default?.(),
                ),
    }),
    Form: defineComponent({
        props: ['options'],
        emits: ['success', 'error'],
        setup:
            (_, { slots }) =>
            () =>
                h(
                    'form',
                    { onSubmit: (event: Event) => event.preventDefault() },
                    slots.default?.({ errors: {}, processing: false }),
                ),
    }),
    router: { post, put: vi.fn() },
}));

enableAutoUnmount(afterEach);
beforeEach(() => {
    post.mockReset();
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
        this.dispatchEvent(new Event('close'));
    };
});

const weekly = {
    id: 'bread',
    name: 'Pa de sègol',
    unit: 'peça',
    stock: false,
    active: true,
};
const stock = {
    id: 'honey',
    name: 'Mel de romaní',
    unit: 'pot',
    stock: true,
    active: false,
};
const baker: App.Http.ProducerRow = {
    id: 'baker',
    name: 'Forn del Barri',
    cutoffDaysBefore: 3,
    cutoffTime: '20:00',
    accountEmail: null,
    accountInvitationPending: false,
    active: true,
    products: [weekly, stock],
};
const dairy = {
    ...baker,
    id: 'dairy',
    name: 'Formatgeria',
    active: false,
    products: [],
};
const global = { plugins: [installTranslations] };
const directory = (page = Manager) =>
    mount(page, {
        props: { producers: [baker, dairy] },
        global,
        attachTo: document.body,
    });
const row = (product: typeof weekly) => ({
    ...product,
    producerId: baker.id,
    price: '3.50',
    variable: false,
    containersPerUnit: null,
    used: true,
    can: { edit: true, changeClassification: true, delete: false },
    available: product.stock ? '2.000' : null,
});

describe('Producer and product status controls', () => {
    it('explains the effects before a manager deactivates a producer and lets them cancel', async () => {
        const wrapper = directory();
        await wrapper.get('[data-test="deactivate-baker"]').trigger('click');
        await nextTick();
        const dialog = wrapper.get('dialog[open]');
        expect(dialog.text()).toContain('Forn del Barri');
        expect(dialog.text()).toContain('cicles');
        expect(dialog.text()).toContain('estoc');
        expect(dialog.get('form[action]').attributes('action')).toBe(
            '/manage/producers/baker/deactivation',
        );
        await dialog
            .get('[data-test="cancel-producer-status"]')
            .trigger('click');
        await nextTick();
        expect(wrapper.find('dialog[open]').exists()).toBe(false);
        expect(wrapper.find('[data-test="deactivate-baker"]').exists()).toBe(
            true,
        );

        await wrapper.get('[data-test="reactivate-dairy"]').trigger('click');
        await nextTick();
        expect(
            wrapper.get('dialog[open] form[action]').attributes('action'),
        ).toBe('/manage/producers/dairy/deactivation?_method=DELETE');
        expect(wrapper.get('dialog[open]').text()).toContain('Formatgeria');
    });

    it('finds matching products across suppliers and preserves the filter after a status update', async () => {
        const wrapper = directory();
        const search = wrapper.get('#catalogue-search');
        expect(wrapper.find('[data-test="deactivate-bread"]').exists()).toBe(
            false,
        );
        await search.setValue('  SEGOL ');
        expect(wrapper.findAll('ul.pilot-list > li')).toHaveLength(1);
        expect(wrapper.text()).toContain('Pa de sègol');
        expect(wrapper.text()).not.toContain('Mel de romaní');
        const summary = wrapper.get('[data-test="quick-products-baker"]');
        expect(summary.attributes('aria-describedby')).toBe(
            'producer-name-baker',
        );
        expect(wrapper.get('#producer-name-baker').text()).toBe(baker.name);
        expect(summary.text()).toContain('1/1');
        expect(summary.text()).not.toContain('0/0');
        const toggle = wrapper.get('[data-test="deactivate-bread"]');
        const invite = wrapper.get('[data-test="show-invite-baker"]');
        expect(toggle.element.compareDocumentPosition(invite.element)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        const form = toggle.element.closest('form')!;
        expect(form.getAttribute('action')).toBe(
            '/catalogue/producers/baker/products/weekly/bread?_method=DELETE',
        );
        const submit = vi.spyOn(form, 'requestSubmit');
        await toggle.setValue(false);
        expect(submit).toHaveBeenCalledOnce();
        expect((toggle.element as HTMLInputElement).checked).toBe(true);
        await wrapper.setProps({
            producers: [
                { ...baker, products: [{ ...weekly, active: false }, stock] },
                dairy,
            ],
        });
        expect(
            wrapper
                .get('[data-test="reactivate-bread"]')
                .element.closest('form')
                ?.getAttribute('action'),
        ).toBe(
            '/catalogue/producers/baker/products/weekly/bread/reactivation?_method=PUT',
        );
        expect(wrapper.findAll('ul.pilot-list > li')).toHaveLength(1);
        expect(summary.text()).toContain('0/1');
    });

    it('lets Catalogue switch both modes in place without producer actions or invitations', async () => {
        const wrapper = directory(Catalogue);
        await wrapper
            .get('[data-test="quick-products-baker"]')
            .trigger('click');
        expect(
            wrapper
                .get('[data-test="reactivate-honey"]')
                .element.closest('form')
                ?.getAttribute('action'),
        ).toBe(
            '/catalogue/producers/baker/products/stock/honey/reactivation?_method=PUT',
        );
        expect(wrapper.find('[data-test="deactivate-bread"]').exists()).toBe(
            true,
        );
        expect(wrapper.find('[data-test="deactivate-baker"]').exists()).toBe(
            false,
        );
        expect(wrapper.find('[data-test="reactivate-dairy"]').exists()).toBe(
            false,
        );
        expect(wrapper.find('[data-test^="invite-"]').exists()).toBe(false);
        await wrapper
            .get('[data-test="quick-products-baker"]')
            .trigger('click');
        expect(wrapper.find('[data-test="reactivate-honey"]').exists()).toBe(
            false,
        );
    });

    it('combines producer status, search and purchase mode, and clears the no-results state', async () => {
        const wrapper = directory();
        await wrapper.get('[data-test="mode-stock"]').trigger('click');
        expect(wrapper.text()).toContain('Mel de romaní');
        expect(wrapper.text()).not.toContain('Pa de sègol');
        expect(wrapper.text()).not.toContain('Formatgeria');
        wrapper
            .getComponent(FormSelect)
            .vm.$emit('update:modelValue', 'inactive');
        await nextTick();
        expect(wrapper.find('ul.pilot-list').exists()).toBe(false);
        expect(wrapper.get('[data-test="no-matches"]').text()).toContain(
            'productor',
        );
        await wrapper.get('[data-test="clear-filters"]').trigger('click');
        expect(wrapper.findAll('ul.pilot-list > li')).toHaveLength(2);
        await wrapper.get('#catalogue-search').setValue('formatgeria');
        expect(wrapper.findAll('ul.pilot-list > li')).toHaveLength(1);
        expect(wrapper.find('[data-test="reactivate-dairy"]').exists()).toBe(
            true,
        );
    });

    it('keeps keyboard focus on the switch after saving and returns it to search after clearing filters', async () => {
        const wrapper = mount(Manager, {
            props: { producers: [baker] },
            global,
            attachTo: document.body,
        });
        const search = wrapper.get<HTMLInputElement>('#catalogue-search');
        await search.setValue('romani');
        const toggle = wrapper.get<HTMLInputElement>(
            '[data-test="reactivate-honey"]',
        );
        toggle.element.focus();
        await toggle.setValue(true);
        toggle.element.blur();
        await post.mock.calls[0][2].onFinish();
        await nextTick();
        expect(document.activeElement).toBe(toggle.element);
        const clear = wrapper.get<HTMLButtonElement>(
            '[data-test="clear-filters"]',
        );
        clear.element.focus();
        await clear.trigger('click');
        expect(document.activeElement).toBe(search.element);
    });

    it('saves quick changes in order even when the list is filtered during a request', async () => {
        const wrapper = directory();
        const search = wrapper.get('#catalogue-search');
        await search.setValue('forn');
        const bread = wrapper.get('[data-test="deactivate-bread"]');
        const honey = wrapper.get('[data-test="reactivate-honey"]');
        await bread.setValue(false);
        await honey.setValue(true);
        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][0]).toBe(
            '/catalogue/producers/baker/products/weekly/bread?_method=DELETE',
        );
        expect(bread.attributes('disabled')).toBeDefined();
        expect(honey.attributes('disabled')).toBeDefined();
        await search.setValue('formatgeria');
        post.mock.calls[0][2].onError({ domain: 'Error al pa' });
        await post.mock.calls[0][2].onFinish();
        expect(post).toHaveBeenCalledTimes(2);
        expect(post.mock.calls[1][0]).toBe(
            '/catalogue/producers/baker/products/stock/honey/reactivation?_method=PUT',
        );
        await post.mock.calls[1][2].onFinish();
        await search.setValue('forn');
        expect(wrapper.get('[role="alert"]').text()).toBe('Error al pa');
        expect(
            wrapper
                .get('[data-test="reactivate-honey"]')
                .attributes('disabled'),
        ).toBeUndefined();
    });

    it('offers product status and mode filters on the full page, including used stock of an inactive producer', async () => {
        const wrapper = mount(Products, {
            props: {
                producer: { ...baker, active: false },
                products: [row(weekly), row(stock)],
                canCreateStock: true,
            },
            global,
        });
        expect(
            wrapper.get('[data-test="producer-deactivated"]').text(),
        ).toContain('estoc');
        expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(2);
        await wrapper.get('#catalogue-search').setValue('romani');
        expect(wrapper.find('[data-test="reactivate-honey"]').exists()).toBe(
            true,
        );
        expect(wrapper.find('[data-test="deactivate-bread"]').exists()).toBe(
            false,
        );
        await wrapper.get('[data-test="mode-weekly"]').trigger('click');
        expect(wrapper.get('[data-test="no-matches"]').text()).toContain(
            'producte',
        );
        await wrapper.get('[data-test="clear-filters"]').trigger('click');
        wrapper
            .getComponent(FormSelect)
            .vm.$emit('update:modelValue', 'active');
        await nextTick();
        expect(wrapper.find('[data-test="deactivate-bread"]').exists()).toBe(
            true,
        );
        expect(wrapper.find('[data-test="reactivate-honey"]').exists()).toBe(
            false,
        );
    });

    it('keeps the posted state, disables repeat submissions and surfaces the product error', async () => {
        const error = 'No s’ha pogut desar.';
        const wrapper = mount(Products, {
            props: {
                producer: baker,
                products: [row({ ...stock, active: true })],
                canCreateStock: true,
            },
            global,
            attachTo: document.body,
        });
        const toggle = wrapper.get('[data-test="deactivate-honey"]');
        await toggle.setValue(false);
        expect(toggle.attributes('disabled')).toBeDefined();
        expect((toggle.element as HTMLInputElement).checked).toBe(true);
        post.mock.calls[0][2].onError({ domain: error });
        await post.mock.calls[0][2].onFinish();
        await nextTick();
        expect(toggle.attributes('disabled')).toBeUndefined();
        const form = toggle.element.closest('form')!;
        expect(form.getAttribute('action')).toBe(
            '/catalogue/producers/baker/products/stock/honey?_method=DELETE',
        );
        expect(form.querySelector('[role="alert"]')?.textContent).toContain(
            error,
        );
    });

    it('handles a connection failure next to the switch and clears it on retry', async () => {
        const wrapper = directory(Catalogue);
        await wrapper.get('#catalogue-search').setValue('segol');
        const toggle = wrapper.get('[data-test="deactivate-bread"]');
        await toggle.setValue(false);
        const visit = post.mock.calls[0][2];
        expect(visit.onNetworkError()).toBe(false);
        await visit.onFinish();
        expect(wrapper.get('[role="alert"]').text()).toBe(
            'No s’ha pogut canviar l’estat.',
        );
        expect(toggle.attributes('disabled')).toBeUndefined();
        await toggle.setValue(false);
        expect(post).toHaveBeenCalledTimes(2);
        expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    });
});
