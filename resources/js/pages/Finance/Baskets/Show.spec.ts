// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, nextTick } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { mount } from '@vue/test-utils';
import { router } from '@inertiajs/vue3';
import { installTranslations } from '@/lib/i18n';
import { reset } from 'laravel-vue-i18n';
import Show from './Show.vue';
import HouseholdWalletController from '@/actions/App/Http/Controllers/Finance/HouseholdWalletController';
import BasketController from '@/actions/App/Http/Controllers/Finance/BasketController';
import { withServerFlags } from '@/testing/basketFlags';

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
        usePage: () => ({ props: { errors: {} } }),
        router: { post: vi.fn(), put: vi.fn(), delete: vi.fn() },
    };
});

const basket = withServerFlags(
    {
        id: 'basket',
        householdId: 'household',
        householdName: 'Household K',
        state: 'draft',
        stockLines: [],
        returnLines: [
            {
                returnItemId: 'jar',
                name: 'Glass jar',
                amountCents: 50,
                quantity: 1,
                creditCents: 50,
            },
        ],
        totalCents: -50,
        effectiveTotalCents: -50,
        adjustments: [],
        collectionEvents: [],
        pendingCollection: true,
        weeklyLines: [],
        kind: 'stock',
        late: false,
        balanceCents: 0,
        projectedBalanceCents: 50,
        validatedAt: null,
        collectedAt: null,
    },
    'staff',
);

describe('Finance basket detail', () => {
    it('titles a late weekly basket apart from the base weekly basket (R19)', async () => {
        const html = async (late: boolean) => {
            const app = createSSRApp(Show, {
                basket: withServerFlags(
                    { ...basket, kind: 'weekly', late },
                    'staff',
                ),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            });
            installTranslations(app);

            return renderToString(app);
        };

        expect(await html(false)).toContain('Cistella setmanal');
        expect(await html(false)).not.toContain('Cistella tardana');
        expect(await html(true)).toContain('Cistella tardana');
    });

    it('shows a never-collected validated basket as pending without history or correction form', async () => {
        const app = createSSRApp(Show, {
            basket: withServerFlags(
                {
                    ...basket,
                    state: 'validated',
                    collectionEvents: [],
                    collectedAt: null,
                },
                'staff',
            ),
            containerBalance: 0,
            stockProducts: [],
            returnItems: [],
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).toContain('data-test="original-collection"');
        expect(html).toContain('Encara no s’ha recollit');
        expect(html).toContain('data-test="effective-collection"');
        expect(html).toContain('Pendent de recollida');
        expect(html).not.toContain('data-test="collection-history"');
        expect(html).not.toContain('data-test="collection-correction-form"');
        expect(html).toContain('data-test="collect-basket"');
    });

    it('posts a collection correction with a stable identity and resets on success (R23b)', async () => {
        const post = vi.spyOn(router, 'post');
        post.mockClear();
        const wrapper = mount(Show, {
            props: {
                basket: withServerFlags(
                    {
                        ...basket,
                        state: 'collected',
                        collectionEvents: [
                            {
                                id: 'event-1',
                                type: 'collected',
                                authorName: 'manager',
                                occurredAt: '2026-10-30T10:00:00+00:00',
                                reason: null,
                            },
                        ],
                    },
                    'staff',
                ),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        try {
            const form = wrapper.get(
                '[data-test="collection-correction-form"]',
            );
            const reason =
                wrapper.get<HTMLTextAreaElement>('#collection-reason');
            await reason.setValue('  Wrong mark  ');
            await form.trigger('submit');
            expect(post).toHaveBeenCalledTimes(1);
            expect(post.mock.calls[0][0]).toBe(
                '/finance/baskets/basket/collection-corrections',
            );
            const payload = post.mock.calls[0][1] as {
                reason: string;
                correction_id: string;
            };
            expect(payload.reason).toBe('Wrong mark');
            expect(payload.correction_id).toMatch(/^[0-9a-f-]{36}$/);
            await form.trigger('submit');
            expect(
                (post.mock.calls[1][1] as { correction_id: string })
                    .correction_id,
            ).toBe(payload.correction_id);
            post.mock.calls[1][2]?.onSuccess?.({} as never);
            await nextTick();
            expect(reason.element.value).toBe('');
        } finally {
            wrapper.unmount();
            reset();
            post.mockRestore();
        }
    });

    it('submits a signed amount, trimmed reason and stable identity from the real correction form, then resets only on success (R23, R32)', async () => {
        const post = vi.spyOn(router, 'post');
        post.mockClear();
        const wrapper = mount(Show, {
            props: {
                basket: withServerFlags(
                    {
                        ...basket,
                        state: 'validated',
                        adjustments: [],
                        effectiveTotalCents: 1200,
                    },
                    'staff',
                ),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        try {
            const form = wrapper.get('[data-test="basket-correction-form"]');
            const amount = wrapper.get<HTMLInputElement>('#correction-amount');
            const reason =
                wrapper.get<HTMLTextAreaElement>('#correction-reason');
            const button = form.get('button[type="submit"]');
            expect(button.attributes('disabled')).toBeDefined();

            await amount.setValue('0');
            await reason.setValue('Valid reason');
            await form.trigger('submit');
            await amount.setValue('1.5');
            await form.trigger('submit');
            await amount.setValue('-20');
            await reason.setValue('   ');
            await form.trigger('submit');
            expect(post).not.toHaveBeenCalled();

            await reason.setValue('  Corrected jar credit  ');
            await form.trigger('submit');
            expect(post).toHaveBeenCalledTimes(1);
            const first = post.mock.calls[0];
            expect(first[0]).toBe('/finance/baskets/basket/corrections');
            expect(first[1]).toMatchObject({
                amount_cents: -20,
                reason: 'Corrected jar credit',
            });
            const identity = (first[1] as { correction_id: string })
                .correction_id;
            expect(identity).toMatch(/^[0-9a-f-]{36}$/);

            first[2]?.onStart?.({} as never);
            await nextTick();
            expect(button.attributes('disabled')).toBeDefined();
            first[2]?.onFinish?.({} as never);
            await nextTick();
            await form.trigger('submit');
            expect(post).toHaveBeenCalledTimes(2);
            expect(
                (post.mock.calls[1][1] as { correction_id: string })
                    .correction_id,
            ).toBe(identity);

            post.mock.calls[1][2]?.onSuccess?.({} as never);
            await nextTick();
            expect(amount.element.value).toBe('');
            expect(reason.element.value).toBe('');
            expect(button.attributes('disabled')).toBeDefined();

            await amount.setValue('25');
            await reason.setValue('Second correction');
            await form.trigger('submit');
            expect(post).toHaveBeenCalledTimes(3);
            expect(post.mock.calls[2][0]).toBe(
                '/finance/baskets/basket/corrections',
            );
            expect(post.mock.calls[2][1]).toMatchObject({
                amount_cents: 25,
                reason: 'Second correction',
            });
            expect(
                (post.mock.calls[2][1] as { correction_id: string })
                    .correction_id,
            ).not.toBe(identity);
        } finally {
            wrapper.unmount();
            reset();
            post.mockRestore();
        }
    });

    it('renders original and effective totals, correction history and the staff form for a validated basket (R23, R32)', async () => {
        const html = await renderToString(
            createSSRApp(Show, {
                basket: withServerFlags(
                    {
                        ...basket,
                        state: 'validated',
                        totalCents: 1200,
                        effectiveTotalCents: 1000,
                        adjustments: [
                            {
                                id: 'correction-1',
                                amountCents: 200,
                                reason: 'Corrected price',
                                authorName: 'manager',
                                occurredAt: '2026-10-30T11:00:00+00:00',
                                lines: [],
                            },
                        ],
                    },
                    'staff',
                ),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            }),
        );
        expect(html).toContain('data-test="original-basket-total"');
        expect(html).toContain('data-test="effective-basket-total"');
        expect(html).toContain('Corrected price');
        expect(html).toContain('data-test="basket-correction-form"');
    });

    it('renders a return-only credit and enables validation for real return contents (S88)', async () => {
        const html = await renderToString(
            createSSRApp(Show, {
                basket,
                containerBalance: 0,
                stockProducts: [],
                returnItems: [
                    {
                        id: 'jar',
                        name: 'Glass jar',
                        amount: '0.50',
                        amountCents: 50,
                        active: true,
                    },
                ],
            }),
        );

        expect(html).toContain('data-test="return-lines"');
        expect(html).toContain('Glass jar');
        expect(html).toContain('-0,50');
        expect(html).toContain('−0,50');
        const validateButton = html.match(
            /<button[^>]*data-test="validate-basket"[^>]*>/,
        )?.[0];
        expect(validateButton).toBeTruthy();
        expect(validateButton).not.toMatch(/\sdisabled(?:\s|>)/);
    });

    it('keeps validation disabled for an empty draft while leaving cancellation available (S88)', async () => {
        const html = await renderToString(
            createSSRApp(Show, {
                basket: withServerFlags(
                    {
                        ...basket,
                        returnLines: [],
                        totalCents: 0,
                        projectedBalanceCents: 0,
                    },
                    'staff',
                ),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            }),
        );

        const validateButton = html.match(
            /<button[^>]*data-test="validate-basket"[^>]*>/,
        )?.[0];
        expect(validateButton).toMatch(/\sdisabled(?:\s|>)/);
        expect(html).toContain('Cancel draft');
    });

    it('shows a fully reversed validated basket as nothing to collect, without a collect action (R24a)', async () => {
        const app = createSSRApp(Show, {
            basket: withServerFlags(
                {
                    ...basket,
                    state: 'validated',
                    pendingCollection: false,
                    effectiveTotalCents: 0,
                    stockLines: [
                        {
                            stockProductId: 'oil',
                            name: 'Olive oil',
                            unit: 'bottle',
                            quantity: '3.000',
                            unitPriceCents: 1200,
                            amountCents: 3600,
                            effectiveQuantity: '0.000',
                            effectiveAmountCents: 0,
                        },
                    ],
                },
                'staff',
            ),
            containerBalance: 0,
            stockProducts: [],
            returnItems: [],
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).toContain('data-test="basket-status-reversed"');
        expect(html).toContain('data-test="goods-reversed"');
        expect(html).toContain('data-test="effective-quantity"');
        expect(html).not.toContain('data-test="collect-basket"');
        expect(html).not.toContain('data-test="returned-goods"');
    });

    it('posts the returned goods with the correction identity (S86)', async () => {
        const post = vi.spyOn(router, 'post');
        const wrapper = mount(Show, {
            props: {
                basket: withServerFlags(
                    {
                        ...basket,
                        state: 'validated',
                        stockLines: [
                            {
                                stockProductId: 'oil',
                                name: 'Olive oil',
                                unit: 'bottle',
                                quantity: '3.000',
                                unitPriceCents: 1200,
                                amountCents: 3600,
                                effectiveQuantity: '3.000',
                                effectiveAmountCents: 3600,
                            },
                        ],
                    },
                    'staff',
                ),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        await wrapper.get('#correction-amount').setValue('1200');
        await wrapper.get('#correction-reason').setValue('Came back');
        await wrapper.get('[data-test="returned-oil"]').setValue('1');
        await wrapper
            .get('[data-test="basket-correction-form"]')
            .trigger('submit');

        expect(post).toHaveBeenLastCalledWith(
            expect.stringContaining('/corrections'),
            expect.objectContaining({
                amount_cents: 1200,
                reason: 'Came back',
                returned_goods: [{ stock_product_id: 'oil', quantity: '1' }],
            }),
            expect.anything(),
        );
    });

    it('keeps a basket with returned empties pending when its stock is fully reversed (R24a, S88)', async () => {
        const app = createSSRApp(Show, {
            basket: withServerFlags(
                {
                    ...basket,
                    state: 'validated',
                    pendingCollection: true,
                    stockLines: [
                        {
                            stockProductId: 'oil',
                            name: 'Olive oil',
                            unit: 'bottle',
                            quantity: '1.000',
                            unitPriceCents: 1200,
                            amountCents: 1200,
                            effectiveQuantity: '0.000',
                            effectiveAmountCents: 0,
                        },
                    ],
                },
                'staff',
            ),
            containerBalance: 0,
            stockProducts: [],
            returnItems: [],
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).toContain('data-test="basket-status-validated"');
        expect(html).toContain('data-test="collect-basket"');
        expect(html).not.toContain('data-test="goods-reversed"');
    });

    describe('Cancel draft confirmation (R35 confirm contract, S32)', () => {
        const cancel = 'Cancel·la';
        const cancelDraft = 'Cancel·la l’esborrany';
        const mountDraft = () =>
            mount(Show, {
                props: {
                    basket,
                    containerBalance: 0,
                    stockProducts: [],
                    returnItems: [],
                },
                attachTo: document.body,
                global: { plugins: [{ install: installTranslations }] },
            });
        const openerButton = (wrapper: ReturnType<typeof mountDraft>) =>
            wrapper
                .findAll('button')
                .find((button) => button.text() === cancelDraft)!;
        const dialogButton = (label: string) =>
            [
                ...document.body.querySelectorAll<HTMLElement>(
                    '[role="dialog"] button',
                ),
            ].find((button) => button.textContent?.trim() === label)!;
        const settle = async () => {
            await nextTick();
            await new Promise((resolve) => setTimeout(resolve, 0));
            await nextTick();
        };
        const closers: [string, () => Promise<void>][] = [
            [
                'Cancel',
                async () => {
                    dialogButton(cancel).click();
                },
            ],
            [
                'Escape',
                async () => {
                    document.dispatchEvent(
                        new KeyboardEvent('keydown', {
                            key: 'Escape',
                            bubbles: true,
                        }),
                    );
                },
            ],
            [
                '×',
                async () => {
                    document.body
                        .querySelector<HTMLElement>(
                            '[data-slot="dialog-close"]',
                        )!
                        .click();
                },
            ],
        ];

        for (const [name, close] of closers) {
            it(`Cancel in the confirmation sends no request and returns focus to «Cancel draft» (${name})`, async () => {
                const post = vi.spyOn(router, 'post');
                post.mockClear();
                const wrapper = mountDraft();
                const opener = openerButton(wrapper);
                opener.element.focus();
                await opener.trigger('click');
                await settle();

                expect(post).not.toHaveBeenCalled();
                expect(document.activeElement?.textContent?.trim()).toBe(
                    cancel,
                );

                await close();
                await settle();

                expect(post).not.toHaveBeenCalled();
                expect(document.activeElement).toBe(opener.element);
                wrapper.unmount();
            });
        }

        it('sends exactly one request on confirm, with the destructive button second', async () => {
            const post = vi.spyOn(router, 'post');
            post.mockClear();
            const wrapper = mountDraft();
            await openerButton(wrapper).trigger('click');
            await settle();

            const labels = [
                ...document.body.querySelectorAll(
                    '[role="dialog"] [data-slot="dialog-footer"] button',
                ),
            ].map((button) => button.textContent?.trim());
            expect(labels).toEqual([cancel, cancelDraft]);

            dialogButton(cancelDraft).click();
            await settle();

            expect(post).toHaveBeenCalledTimes(1);
            expect(post).toHaveBeenCalledWith(
                expect.stringContaining('/cancellation'),
                {},
                expect.anything(),
            );
            wrapper.unmount();
        });
    });

    describe('page pattern by state (R31, R33, R35, R37, S36)', () => {
        const render = async (row: Partial<typeof basket>) => {
            const app = createSSRApp(Show, {
                basket: withServerFlags({ ...basket, ...row }, 'staff'),
                containerBalance: 0,
                stockProducts: [],
                returnItems: [],
            });
            installTranslations(app);
            const container = document.createElement('div');
            container.innerHTML = await renderToString(app);

            return container;
        };

        const nonDrafts = [
            ['validated', { state: 'validated' as const }],
            ['collected', { state: 'collected' as const }],
            ['cancelled', { state: 'cancelled' as const }],
            [
                'reversed',
                { state: 'validated' as const, pendingCollection: false },
            ],
        ] as const;
        for (const [name, row] of nonDrafts) {
            it(`has no danger zone and no Validate on a ${name} basket`, async () => {
                const page = await render(row);

                expect(
                    page.querySelector('[data-test="danger-zone"]'),
                ).toBeNull();
                expect(
                    page.querySelector('[data-test="cancel-draft"]'),
                ).toBeNull();
                expect(
                    page.querySelector('[data-test="validate-basket"]'),
                ).toBeNull();
            });
        }

        it('puts Cancel draft only in the danger zone of a draft, away from the primary action', async () => {
            const page = await render({});

            const zone = page.querySelector('[data-test="danger-zone"]')!;
            expect(
                zone.querySelector('[data-test="cancel-draft"]'),
            ).not.toBeNull();
            expect(
                page.querySelector(
                    '[data-test="draft-actions"] [data-test="cancel-draft"]',
                ),
            ).toBeNull();
        });

        it('explains a disabled Validate in text linked by aria-describedby', async () => {
            const page = await render({ returnLines: [], totalCents: 0 });

            const validate = page.querySelector(
                '[data-test="validate-basket"]',
            )!;
            const hint = page.querySelector('[data-test="validate-hint"]')!;
            expect(validate.hasAttribute('disabled')).toBe(true);
            expect(hint.textContent).toContain('Afegeix contingut per validar');
            expect(validate.getAttribute('aria-describedby')).toBe(hint.id);
        });

        it('shows the effective total, the current balance as a link to the wallet statement, and projected balance with «Below zero»', async () => {
            const page = await render({
                balanceCents: 100,
                totalCents: 450,
                effectiveTotalCents: 400,
            });

            const figure = (key: string) =>
                page.querySelector(`[data-test="figure-${key}"]`);
            expect(figure('total')?.textContent).toContain('4,00');
            expect(figure('total')?.textContent).not.toContain('4,50');
            expect(figure('balance')?.textContent).toContain('1,00');
            expect(
                figure('balance')
                    ?.querySelector('[data-test="wallet-link"]')
                    ?.getAttribute('href'),
            ).toBe(
                HouseholdWalletController.show.url({
                    household: 'household',
                }),
            );
            expect(figure('projected')?.textContent).toContain(
                'Per sota de zero',
            );
        });

        it('replaces the back link with a breadcrumb trail ending at the basket (R32 item 6)', async () => {
            const page = await render({});

            const trail = page.querySelector('nav[aria-label]');
            const links = [...(trail?.querySelectorAll('a') ?? [])];
            expect(links.map((link) => link.getAttribute('href'))).toContain(
                BasketController.index.url(),
            );
            expect(trail?.textContent).toContain('Household K');
            expect(page.textContent).not.toContain('Totes les cistelles');
        });

        it('says a validated basket is pending physical collection next to Mark collected', async () => {
            const page = await render({ state: 'validated' });

            const pending = page.querySelector(
                '[data-test="pending-collection"]',
            );
            expect(pending?.textContent).toContain(
                'Validada i pendent de recollida física.',
            );
            expect(
                pending?.querySelector('[data-test="collect-basket"]'),
            ).not.toBeNull();
        });

        it('omits the projected balance once it no longer applies and keeps zero', async () => {
            const page = await render({ state: 'validated' });

            expect(
                page.querySelector('[data-test="figure-projected"]'),
            ).toBeNull();

            const zero = await render({ balanceCents: 0, totalCents: 0 });
            expect(
                zero.querySelector('[data-test="figure-projected"]')
                    ?.textContent,
            ).toContain('0,00');
            expect(
                zero.querySelector('[data-test="figure-projected"]')
                    ?.textContent,
            ).not.toContain('Per sota de zero');
        });
    });

    describe('Remove line confirmation (S32)', () => {
        const withStock = withServerFlags(
            {
                ...basket,
                returnLines: [],
                stockLines: [
                    {
                        stockProductId: 'oil',
                        name: 'Olive oil',
                        unit: 'bottle',
                        quantity: '1.000',
                        unitPriceCents: 1200,
                        amountCents: 1200,
                        effectiveQuantity: '1.000',
                        effectiveAmountCents: 1200,
                    },
                ],
            },
            'staff',
        );
        const settle = async () => {
            await nextTick();
            await new Promise((resolve) => setTimeout(resolve, 10));
            await nextTick();
        };
        const key = (target: Element, name: string) =>
            target.dispatchEvent(
                new KeyboardEvent('keydown', { key: name, bubbles: true }),
            );
        const openFromMenu = async () => {
            const wrapper = mount(Show, {
                props: {
                    basket: withStock,
                    containerBalance: 0,
                    stockProducts: [],
                    returnItems: [],
                },
                attachTo: document.body,
                global: { plugins: [{ install: installTranslations }] },
            });
            const trigger = wrapper.get('[data-test="row-actions"]')
                .element as HTMLElement;
            trigger.focus();
            key(trigger, 'Enter');
            await settle();
            document.body
                .querySelector<HTMLElement>('[data-test="row-action-remove"]')!
                .click();
            await settle();

            return { wrapper, trigger };
        };
        const dialogButton = (label: string) =>
            [
                ...document.body.querySelectorAll<HTMLElement>(
                    '[role="dialog"] button',
                ),
            ].find((button) => button.textContent?.trim() === label)!;

        it('names the line and sends nothing on Cancel, returning focus to the row menu', async () => {
            const del = vi.spyOn(router, 'delete');
            del.mockClear();
            const { wrapper, trigger } = await openFromMenu();

            expect(document.body.textContent).toContain(
                'Vols eliminar Olive oil?',
            );
            dialogButton('Cancel·la').click();
            await settle();

            expect(del).not.toHaveBeenCalled();
            expect(document.activeElement).toBe(trigger);
            expect(trigger.hasAttribute('tabindex')).toBe(false);
            wrapper.unmount();
        });

        it('moves focus to the Stock card heading when the confirmed removal deletes the row (D30)', async () => {
            const { wrapper } = await openFromMenu();

            await wrapper.setProps({
                basket: { ...withStock, stockLines: [] },
            });
            dialogButton('Elimina').click();
            await settle();

            expect(document.activeElement?.tagName).toBe('H2');
            expect(document.activeElement?.textContent).toContain('Estoc');
            wrapper.unmount();
        });

        it('deletes once on confirm', async () => {
            const del = vi.spyOn(router, 'delete');
            del.mockClear();
            const { wrapper } = await openFromMenu();

            dialogButton('Elimina').click();
            await settle();

            expect(del).toHaveBeenCalledTimes(1);
            expect(del).toHaveBeenCalledWith(
                expect.stringContaining('/stock-lines/oil'),
                expect.anything(),
            );
            wrapper.unmount();
        });
    });

    it('shows the household container balance, negative included (R18a, S92)', async () => {
        const app = createSSRApp(Show, {
            basket,
            containerBalance: -2,
            stockProducts: [],
            returnItems: [],
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).toMatch(
            /data-test="container-balance"[^>]*>.*Envasos per retornar.*−2/s,
        );
    });
});
