// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { router } from '@inertiajs/vue3';
import { installTranslations } from '@/lib/i18n';
import Create from './Create.vue';

const form = vi.hoisted(() => ({
    errors: {} as Record<string, string>,
    processing: false,
    real: false,
}));

vi.mock('@inertiajs/vue3', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@inertiajs/vue3')>();

    return {
        router: actual.router,
        Head: () => null,
        Link: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h('a', attrs, slots.default?.()),
        }),
        Form: defineComponent({
            inheritAttrs: false,
            setup:
                (_, { attrs, slots }) =>
                () =>
                    form.real
                        ? h(actual.Form, attrs, slots)
                        : h('form', slots.default?.({ ...form })),
        }),
    };
});

const producer = {
    id: 'producer-1',
    name: 'La Figuera',
} as App.Http.ProducerRow;

async function render(state: Partial<typeof form> = {}) {
    form.errors = state.errors ?? {};
    form.processing = state.processing ?? false;
    const app = createSSRApp(Create, { producer });
    installTranslations(app);
    return renderToString(app);
}

function submit(html: string) {
    return html.match(
        /<button[^>]*data-test="save-stock-product".*?<\/button>/,
    )![0];
}

const fieldErrors = {
    name: 'El nom ja existeix.',
    unit: 'La unitat és obligatòria.',
    price: 'El preu ha de ser un import positiu.',
    containers_per_unit: 'Els envasos han de ser un número.',
};

describe('Stock product creation in the Catàleg area', () => {
    it('titles the page and names the supplying producer', async () => {
        const html = await render();
        expect(html).toContain('Producte d’estoc nou');
        expect(html).toContain('La Figuera');
        expect(html).toContain(
            'href="/catalogue/producers/producer-1/products"',
        );
    });

    it('offers an enabled create submit with a persistent label per field', async () => {
        const html = await render();
        expect(submit(html)).toMatch(
            />(<!---->|<!--\[-->)*\s*Crea(<!--\]-->)*<\/button>$/,
        );
        expect(submit(html)).not.toMatch(/ disabled[ >]/);
        for (const id of ['name', 'unit', 'price', 'containers_per_unit'])
            expect(html).toContain(`for="${id}"`);
    });

    it.each(Object.entries(fieldErrors))(
        'shows the %s error right after its input',
        async (field, message) => {
            const html = await render({ errors: { [field]: message } });
            expect(html).toMatch(
                new RegExp(
                    `<input[^>]*id="${field}"[^>]*>\\s*(<!---->)?<div[^>]*>\\s*<p class="text-sm text-destructive">\\s*${message}\\s*</p>`,
                ),
            );
        },
    );

    it('shows all four errors at once', async () => {
        const html = await render({ errors: fieldErrors });
        for (const message of Object.values(fieldErrors))
            expect(html).toContain(message);
    });

    it('disables the submit and shows progress in it only while processing', async () => {
        const busy = submit(await render({ processing: true }));
        expect(busy).toMatch(/ disabled[ >]/);
        expect(busy).toContain('role="status"');
        expect(submit(await render())).not.toContain('role="status"');
    });

    it('heads the form panel with the product data section', async () => {
        expect(await render()).toMatch(
            /<form[^>]*>(<!--\[-->|<!---->)*<header[^>]*col-span-full[^>]*>(<!--\[-->|<!---->)*<h2[^>]*>\s*Dades del producte\s*<\/h2>/,
        );
    });
});

describe('Stock product creation with the real form', () => {
    afterEach(() => {
        form.real = false;
        vi.restoreAllMocks();
        document.body.innerHTML = '';
    });

    // Only the network is doubled: Inertia's own form collects the fields and applies the refusal.
    function mountPage() {
        form.real = true;
        const visit = vi.spyOn(router, 'visit').mockImplementation(() => {});
        const wrapper = mount(Create, {
            props: { producer },
            attachTo: document.body,
            global: { plugins: [{ install: installTranslations }] },
        });
        const field = (name: string) =>
            wrapper.get<HTMLInputElement>(`#${name}`);
        return { wrapper, visit, field };
    }

    it('focuses the refused price, keeps the draft and sends the corrected price once', async () => {
        const { wrapper, visit, field } = mountPage();
        await field('name').setValue('Mel de romaní');
        await field('unit').setValue('pot');
        await field('containers_per_unit').setValue('2');
        await field('variable').setValue(true);
        await field('price').setValue('6,555');

        await wrapper.get('form').trigger('submit');
        visit.mock.calls[0][1]!.onError!({ price: 'Preu no vàlid.' });
        await flushPromises();

        expect(document.activeElement).toBe(field('price').element);
        expect(field('price').attributes('aria-describedby')).toBe(
            'price-error',
        );
        expect(field('name').element.value).toBe('Mel de romaní');
        expect(field('unit').element.value).toBe('pot');
        expect(field('containers_per_unit').element.value).toBe('2');
        expect(field('variable').element.checked).toBe(true);

        await field('price').setValue('6,55');
        await wrapper.get('form').trigger('submit');

        expect(visit).toHaveBeenCalledTimes(2);
        const [url, options] = visit.mock.calls[1];
        expect(url).toEqual('/catalogue/producers/producer-1/products/stock');
        expect(options!.method).toBe('post');
        expect(options!.data).toEqual({
            name: 'Mel de romaní',
            unit: 'pot',
            price: '6,55',
            variable: '1',
            containers_per_unit: '2',
        });
    });

    it('sends nothing when only the variable-quantity checkbox changes', async () => {
        const { visit, field } = mountPage();

        await field('variable').setValue(true);
        await flushPromises();

        expect(visit).not.toHaveBeenCalled();
    });

    it('orders the fields name, unit, price, containers and variable, then Cancel and Create', () => {
        const { wrapper } = mountPage();

        const controls = wrapper
            .findAll('form input:not([type="hidden"]), form a, form button')
            .map(
                (control) =>
                    control.attributes('id') ??
                    control.attributes('href') ??
                    control.attributes('data-test'),
            );

        expect(controls).toEqual([
            'name',
            'unit',
            'price',
            'containers_per_unit',
            'variable',
            '/catalogue/producers/producer-1/products',
            'save-stock-product',
        ]);
    });
});
