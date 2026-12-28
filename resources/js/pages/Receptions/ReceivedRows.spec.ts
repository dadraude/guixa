// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';
import Show from './Show.vue';

type Options = {
    errorBag?: string;
    onError: (errors: Record<string, string>) => void;
    onFinish: () => void;
    onCancel: () => void;
};
const put = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');
    const stub = (tag: string) =>
        defineComponent({
            setup:
                (_, { slots }) =>
                () =>
                    h(tag, slots.default?.({ errors: {}, processing: false })),
        });

    return {
        Head: () => null,
        Link: stub('a'),
        Form: stub('form'),
        usePage: () => ({ props: { errors: {} } }),
        router: { put, visit: vi.fn() },
    };
});

const product = (productId: string, hasManualAllocations: boolean) => ({
    productId,
    name: productId,
    unit: 'u',
    variable: false,
    nobodyOrdered: false,
    ordered: '10.000',
    received: '10.000',
    allocated: '10.000',
    delivered: '10.000',
    difference: '0.000',
    balanced: true,
    balancedForDistribution: true,
    hasManualAllocations,
    hasAdjustments: false,
    allocations: [
        {
            householdId: 'soler',
            householdName: 'Can Soler',
            ordered: '10.000',
            allocated: '10.000',
            byHand: hasManualAllocations,
            delivered: '10.000',
            adjusted: false,
        },
    ],
});

const mounted: { unmount: () => void }[] = [];

function page(
    can: { validate?: boolean; distribute?: boolean } = {},
    unorderedOptions: App.Http.ReceptionOptionRow[] = [],
) {
    const wrapper = mount(Show, {
        attachTo: document.body,
        props: {
            reception: {
                cycleId: 'cycle',
                producerId: 'serra',
                producerName: 'Can Serra',
                pickupDate: '2027-01-14',
                products: [
                    product('tomato', false),
                    product('lettuce', true),
                    product('carrot', false),
                    { ...product('leek', false), nobodyOrdered: true },
                ],
                unorderedOptions,
            },
            distribution: {
                validated: false,
                distributed: false,
                settled: false,
            },
            can: {
                edit: true,
                validate: false,
                distribute: false,
                reopen: false,
                ...can,
            },
            households: [],
        },
    });
    mounted.push(wrapper);
    const input = (id: string) =>
        wrapper.get<HTMLInputElement>(`#received-${id}`);
    const button = (id: string) =>
        wrapper.get<HTMLButtonElement>(`[data-test="save-received-${id}"]`);
    const save = async (id: string, value: string) => {
        await input(id).setValue(value);
        await wrapper
            .get(`[data-test="received-form-${id}"]`)
            .trigger('submit');
        await nextTick();
    };

    return { wrapper, input, button, save };
}

const sentOptions = (call: number) => put.mock.calls[call][2] as Options;
const finish = async (call: number) => {
    sentOptions(call).onFinish();
    await nextTick();
    await nextTick();
};
const inBody = (selector: string) =>
    document.body.querySelector<HTMLElement>(selector);

afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount());
    document.body.innerHTML = '';
    put.mockReset();
});

describe('received totals', () => {
    it('keeps the other products usable while one total is saving (R43, S42)', async () => {
        const { wrapper, input, button, save } = page();
        await input('carrot').setValue('8,5');

        await save('tomato', '9');

        expect(button('tomato').element.disabled).toBe(true);
        expect(button('tomato').find('[role="status"]').exists()).toBe(true);
        expect(button('carrot').element.disabled).toBe(false);
        expect(input('carrot').element.value).toBe('8,5');
        const allocationSave = wrapper.get<HTMLButtonElement>(
            '[data-test="allocation-carrot-soler"] button',
        );
        expect(allocationSave.element.disabled).toBe(true);

        await save('carrot', '8,5');
        expect(put).toHaveBeenCalledTimes(1);
        expect(button('carrot').element.disabled).toBe(true);

        await finish(0);
        expect(put).toHaveBeenCalledTimes(2);
        expect(button('tomato').element.disabled).toBe(false);
        await finish(1);
        expect(allocationSave.element.disabled).toBe(false);
    });

    it('shows a refusal on the product that was saved, keeping its draft and focusing it (R46)', async () => {
        const { wrapper, input, button, save } = page();
        button('tomato').element.focus();
        await save('tomato', '-1');
        (document.activeElement as HTMLElement).blur();

        expect(sentOptions(0).errorBag).toBe('received-tomato');
        sentOptions(0).onError({ domain: 'Refused.' });
        await finish(0);

        expect(inBody('#received-tomato-error')?.textContent).toContain(
            'Refused.',
        );
        expect(input('tomato').attributes('aria-invalid')).toBe('true');
        expect(input('tomato').attributes('aria-describedby')).toBe(
            'received-tomato-error',
        );
        expect(input('tomato').element.value).toBe('-1');
        expect(document.activeElement).toBe(input('tomato').element);
        expect(input('carrot').attributes('aria-invalid')).toBeUndefined();
        expect(wrapper.get('[data-test="domain-error"]').text()).toBe('');
    });

    it('returns focus to Save after a save, unless the receiver moved to another row (R46)', async () => {
        const { input, button, save } = page();
        await save('tomato', '9');
        (document.activeElement as HTMLElement).blur();
        await finish(0);
        expect(document.activeElement).toBe(button('tomato').element);

        await save('tomato', '8');
        input('carrot').element.focus();
        await finish(1);
        expect(document.activeElement).toBe(input('carrot').element);

        await save('tomato', '7');
        await save('carrot', '7');
        (document.activeElement as HTMLElement).blur();
        await finish(2);
        expect(document.activeElement).toBe(document.body);
        await finish(3);
        expect(document.activeElement).toBe(button('carrot').element);

        // Enter from the field: the receiver is still typing there when the answer arrives.
        input('tomato').element.focus();
        await save('tomato', '6');
        await finish(4);
        expect(document.activeElement).toBe(input('tomato').element);
    });

    it('moves no focus when another visit interrupts the queue, and restores it on the retry (R46)', async () => {
        const { input, button, save } = page();
        await save('tomato', '9');
        await save('carrot', '9');
        (document.activeElement as HTMLElement).blur();

        sentOptions(0).onCancel();
        await finish(0);

        expect(input('tomato').attributes('aria-invalid')).toBe('true');
        expect(input('carrot').attributes('aria-invalid')).toBe('true');
        expect(document.activeElement).toBe(document.body);

        await save('carrot', '9');
        (document.activeElement as HTMLElement).blur();
        await finish(1);
        expect(document.activeElement).toBe(button('carrot').element);
    });

    it('restores only the dismissed total and overwrites once when confirmed (R43, S42)', async () => {
        const { input, save } = page();
        await input('tomato').setValue('8,5');

        await save('lettuce', '11');
        expect(inBody('[role="dialog"]')?.textContent).toContain('Can Soler');
        inBody('[data-test="cancel-overwrite-lettuce"]')!.click();
        await nextTick();
        await nextTick();

        expect(put).not.toHaveBeenCalled();
        expect(input('lettuce').element.value).toBe('10.000');

        await save('lettuce', '11');
        inBody('[data-test="confirm-overwrite-lettuce"]')!.click();
        await nextTick();

        expect(put).toHaveBeenCalledTimes(1);
        expect(put.mock.calls[0][0]).toBe(
            '/receptions/cycle/serra/products/lettuce/received',
        );
        expect(put.mock.calls[0][1]).toEqual({
            received: '11',
            overwrite_manual: true,
        });
        expect(input('tomato').element.value).toBe('8,5');
    });

    const allocate = async (wrapper: ReturnType<typeof page>['wrapper']) =>
        wrapper
            .get('[data-test="allocation-tomato-soler"] form')
            .trigger('submit');
    const pageError = (wrapper: ReturnType<typeof page>['wrapper']) =>
        wrapper.get('[data-test="domain-error"]').text();

    it('holds the total of the product whose allocation is saving, so the warning can name it (R43)', async () => {
        const { wrapper, button, save } = page();

        await wrapper
            .get('[data-test="allocation-lettuce-soler"] form')
            .trigger('submit');

        expect(button('lettuce').element.disabled).toBe(true);
        expect(button('lettuce').find('[role="status"]').exists()).toBe(false);
        expect(button('tomato').element.disabled).toBe(false);
        await finish(0);
        expect(button('lettuce').element.disabled).toBe(false);
        await save('lettuce', '11');
        expect(inBody('[role="dialog"]')).not.toBeNull();
    });

    it('keeps an allocation refusal at page level past a queued total, until a later save (R46)', async () => {
        const { wrapper, save } = page();
        await allocate(wrapper);
        await save('carrot', '9');

        expect(sentOptions(0).errorBag).toBeUndefined();
        sentOptions(0).onError({ domain: 'Refused.' });
        await finish(0);
        await finish(1);
        expect(pageError(wrapper)).toBe('Refused.');

        await save('carrot', '8');
        expect(pageError(wrapper)).toBe('');
    });

    it.each([
        ['validate-form', { validate: true }],
        ['distribute-form', { distribute: true }],
        ['add-product', {}],
        ['unordered-total-leek', {}],
    ])(
        'drops an allocation refusal once the %s succeeds (R46)',
        async (form, can) => {
            const { wrapper } = page(can, [
                {
                    productId: 'pepper',
                    name: 'Pepper',
                    unit: 'kg',
                    variable: false,
                },
            ]);
            await allocate(wrapper);
            sentOptions(0).onError({ domain: 'Refused.' });
            await finish(0);

            (
                wrapper.findComponent(`[data-test="${form}"]`) as VueWrapper
            ).vm.$emit('success');
            await nextTick();

            expect(pageError(wrapper)).toBe('');
        },
    );
});
