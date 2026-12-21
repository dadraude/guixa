// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import Show from './Show.vue';

const visit = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');

    return {
        Head: () => null,
        Link: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h('a', attrs, slots.default?.()),
        }),
        Form: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h(
                        'form',
                        attrs,
                        slots.default?.({ errors: {}, processing: false }),
                    ),
        }),
        usePage: () => ({ props: { errors: { domain: 'Nope' } } }),
        router: { put: vi.fn(), visit },
    };
});

const allocation = (
    id: string,
    name: string,
    ordered: string,
    byHand = false,
) => ({
    householdId: id,
    householdName: name,
    ordered,
    allocated: ordered,
    byHand,
    delivered: ordered,
    adjusted: false,
});

const reception = {
    cycleId: 'cycle',
    producerId: 'baker',
    producerName: 'Baker',
    pickupDate: '2026-11-07',
    products: [
        {
            productId: 'bread',
            name: 'Bread',
            unit: 'loaf',
            variable: false,
            nobodyOrdered: false,
            ordered: '20.000',
            received: '15.000',
            allocated: '14.000',
            delivered: '14.000',
            difference: '1.000',
            balanced: false,
            balancedForDistribution: false,
            hasManualAllocations: true,
            hasAdjustments: false,
            allocations: [
                allocation('a', 'Household A', '4.000'),
                allocation('c', 'Household C', '10.000', true),
            ],
        },
        {
            productId: 'rye',
            name: 'Rye',
            unit: 'loaf',
            variable: false,
            nobodyOrdered: true,
            ordered: '0.000',
            received: '3.000',
            allocated: '3.000',
            delivered: '3.000',
            difference: '0.000',
            balanced: true,
            balancedForDistribution: true,
            hasManualAllocations: false,
            hasAdjustments: false,
            allocations: [],
        },
    ],
    unorderedOptions: [],
};

const open = { validated: false, distributed: false, settled: false };
const managerCan = {
    edit: true,
    validate: true,
    distribute: false,
    reopen: false,
};
const receiverCan = {
    edit: true,
    validate: false,
    distribute: false,
    reopen: false,
};

const mounted = async (props: Record<string, unknown>) => {
    const container = document.createElement('div');
    container.innerHTML = await renderToString(createSSRApp(Show, props));

    return container;
};

afterEach(() => {
    document.body.innerHTML = '';
    visit.mockClear();
});

describe('reception page', () => {
    it('reopens through the same route and method as the old form once More is opened', async () => {
        const wrapper = mount(Show, {
            attachTo: document.body,
            props: {
                reception,
                distribution: {
                    validated: true,
                    distributed: true,
                    settled: true,
                },
                can: {
                    edit: false,
                    validate: false,
                    distribute: false,
                    reopen: true,
                },
                households: [],
            },
        });

        await wrapper
            .get('[data-test="more-actions"]')
            .trigger('keydown', { key: 'Enter' });
        await nextTick();
        await nextTick();

        const item = document.body.querySelector(
            '[data-test="reopen-reception"]',
        );
        expect(item?.textContent?.trim()).toBe('Reopen reception');

        item?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await nextTick();

        expect(visit).toHaveBeenCalledOnce();
        expect(visit.mock.calls[0][0]).toBe(
            '/receptions/cycle/baker/distribution?_method=DELETE',
        );
        expect(visit.mock.calls[0][1]).toMatchObject({
            method: 'post',
            preserveScroll: true,
        });
        wrapper.unmount();
    });

    it('disables the reopen item while the request is in flight', async () => {
        visit.mockImplementation((_url, options) => options.onStart());
        const wrapper = mount(Show, {
            attachTo: document.body,
            props: {
                reception,
                distribution: {
                    validated: true,
                    distributed: true,
                    settled: true,
                },
                can: {
                    edit: false,
                    validate: false,
                    distribute: false,
                    reopen: true,
                },
                households: [],
            },
        });
        const openMenu = async () => {
            await wrapper
                .get('[data-test="more-actions"]')
                .trigger('keydown', { key: 'Enter' });
            await nextTick();
            await nextTick();

            return document.body.querySelector(
                '[data-test="reopen-reception"]',
            );
        };

        (await openMenu())?.dispatchEvent(
            new MouseEvent('click', { bubbles: true }),
        );
        await nextTick();
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect((await openMenu())?.hasAttribute('data-disabled')).toBe(true);
        wrapper.unmount();
        visit.mockReset();
    });

    it('keeps a visible label on the add-product select', async () => {
        const page = await mounted({
            reception: {
                ...reception,
                unorderedOptions: [
                    { productId: 'pepper', name: 'Pepper', unit: 'kg' },
                ],
            },
            distribution: open,
            can: managerCan,
            households: [],
        });

        const label = page.querySelector('label[for="unordered-product"]');

        expect(label?.textContent?.trim()).toBe('Add a product nobody ordered');
        expect(label?.classList.contains('sr-only')).toBe(false);
    });

    it('shows the balanced figure with its attention text, and none when nothing was ordered', async () => {
        const page = await mounted({
            reception,
            distribution: open,
            can: managerCan,
            households: [],
        });

        expect(
            page.querySelector('[data-test="figure-balanced"]')?.textContent,
        ).toContain('1 of 2');
        expect(
            page.querySelector('[data-test="figure-balanced"]')?.textContent,
        ).toContain('Not balanced');
        expect(
            page.querySelectorAll('section[aria-labelledby] > div > h2'),
        ).toHaveLength(2);
        expect(page.querySelectorAll('h1')).toHaveLength(1);

        const empty = await mounted({
            reception: { ...reception, products: [] },
            distribution: open,
            can: managerCan,
            households: [],
        });

        expect(empty.querySelector('[data-test="figure-balanced"]')).toBeNull();
        expect(
            empty.querySelector('[data-test="no-products"]')?.textContent,
        ).toContain('Nothing was ordered');
    });

    it('offers one primary for an unvalidated reception', async () => {
        const page = await mounted({
            reception,
            distribution: open,
            can: managerCan,
            households: [],
        });

        const buttons = page.querySelectorAll(
            '[data-test="distribution"] button',
        );

        expect(
            [...buttons].map((button) => button.textContent?.trim()),
        ).toEqual(['Validate reception']);
        expect(
            page.querySelectorAll('[data-test="validate-form"] button'),
        ).toHaveLength(1);
        expect(page.querySelector('[data-test="distribute-form"]')).toBeNull();
        expect(page.querySelector('[data-test="more-actions"]')).toBeNull();
        expect(page.querySelector('[data-test="reopen-reception"]')).toBeNull();
        expect(page.querySelector('.detail-page')).not.toBeNull();
    });

    it('shows each product with its totals and flags the unbalanced ones', async () => {
        const html = await renderToString(
            createSSRApp(Show, {
                reception,
                distribution: open,
                can: managerCan,
                households: [{ id: 'd', name: 'Household D' }],
            }),
        );

        expect(html).toContain('Reception: Baker');
        expect(html).toContain('Unbalanced by 1,000 loaf');
        expect(html).toContain('data-test="balanced"');
        expect(html).toContain('Set by hand');
        expect(html).toContain('Another household…');
        expect(html).toContain('Nope');
    });

    it('flags a pickup adjustment but still lets the producer be distributed', async () => {
        const adjusted = {
            ...reception,
            products: [
                {
                    ...reception.products[1],
                    delivered: '3.120',
                    difference: '-0.120',
                    balanced: false,
                    hasAdjustments: true,
                },
            ],
        };

        const html = await renderToString(
            createSSRApp(Show, {
                reception: adjusted,
                distribution: {
                    validated: true,
                    distributed: false,
                    settled: false,
                },
                can: { ...managerCan, validate: false, distribute: true },
                households: [],
            }),
        );

        expect(html).toContain('data-test="adjusted"');
        expect(html).toContain('3,120 loaf');
        expect(html).not.toContain('data-test="distribute-hint"');
    });

    it('lets a manager correct the total of a product nobody ordered instead of the proportional form', async () => {
        const html = await renderToString(
            createSSRApp(Show, {
                reception,
                distribution: open,
                can: managerCan,
                households: [],
            }),
        );

        expect(html).toContain('data-test="unordered-total-rye"');
        expect(html).not.toContain('data-test="received-form-rye"');
        expect(html).toContain('data-test="received-form-bread"');
    });

    it('keeps distributing disabled with its reason while a validated product is unbalanced', async () => {
        const page = await mounted({
            reception,
            distribution: { ...open, validated: true },
            can: { ...managerCan, validate: false, distribute: true },
            households: [],
        });

        const button = page.querySelector(
            '[data-test="distribute-form"] button',
        );

        expect(button?.hasAttribute('disabled')).toBe(true);
        expect(button?.getAttribute('aria-describedby')).toBe(
            'distribute-hint',
        );
        expect(page.querySelector('#distribute-hint')?.textContent).toContain(
            'Distribute once the reception is validated',
        );
        expect(page.querySelector('[data-test="validate-form"]')).toBeNull();
        expect(page.querySelector('[data-test="validated"]')).not.toBeNull();
    });

    it('offers the reopen action only inside More once the reception is distributed, until the cycle closes', async () => {
        const render = (closed: boolean) =>
            mounted({
                reception,
                distribution: {
                    validated: true,
                    distributed: true,
                    settled: true,
                    closed,
                },
                can: {
                    edit: false,
                    validate: false,
                    distribute: false,
                    reopen: !closed,
                },
                households: [{ id: 'd', name: 'Household D' }],
            });

        const page = await render(false);

        expect(page.querySelector('[data-test="distributed"]')).not.toBeNull();
        expect(page.querySelector('[data-test="more-actions"]')).not.toBeNull();
        expect(page.querySelector('[data-test="distribution"]')).toBeNull();
        expect(page.querySelector('[data-test="reopen-reception"]')).toBeNull();
        expect(page.querySelector('[data-test="validate-form"]')).toBeNull();
        expect(page.querySelector('[data-test="distribute-form"]')).toBeNull();
        expect(page.innerHTML).not.toContain('data-test="received-form-bread"');
        expect(page.innerHTML).not.toContain('data-test="unordered-total-rye"');
        expect(page.innerHTML).not.toContain('Household D');
        expect(page.innerHTML).toContain('data-test="allocated-value"');
        expect(
            (await render(true)).querySelector('[data-test="more-actions"]'),
        ).toBeNull();
    });

    it('shows a receiver the editing controls but no validate, distribute or reopen action', async () => {
        const html = await renderToString(
            createSSRApp(Show, {
                reception,
                distribution: open,
                can: receiverCan,
                households: [{ id: 'd', name: 'Household D' }],
            }),
        );

        expect(html).toContain('data-test="received-form-bread"');
        expect(html).toContain('Another household…');
        expect(html).not.toContain('data-test="validate-form"');
        expect(html).not.toContain('data-test="distribute-form"');
        expect(html).not.toContain('data-test="distribute-hint"');
        expect(html).not.toContain('data-test="more-actions"');
        expect(html).not.toContain('data-test="distribution"');
    });
});
