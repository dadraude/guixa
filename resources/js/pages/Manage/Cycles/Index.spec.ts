// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent, h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { installTranslations } from '@/lib/i18n';
import { renderToString } from 'vue/server-renderer';
import Index from './Index.vue';

const reload = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/vue3', () => ({
    router: { reload },
    Head: () => null,
    Link: defineComponent({
        setup:
            (_, { slots }) =>
            () =>
                h('a', slots.default?.()),
    }),
    Form: defineComponent({
        setup:
            (_, { slots }) =>
            () =>
                h('form', slots.default?.({ errors: {}, processing: false })),
    }),
}));

describe('manager cycles', () => {
    it('reads the cycle opening only when the dialog opens and hands it to the dialog', async () => {
        HTMLDialogElement.prototype.showModal = function () {
            this.open = true;
        };
        HTMLDialogElement.prototype.close = function () {
            this.open = false;
        };
        const wrapper = mount(Index, {
            props: {
                cycles: [],
                producers: [],
                pickupWeekday: 4,
                pendingCollections: {},
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        try {
            expect(reload).not.toHaveBeenCalled();
            await wrapper
                .get('[data-test="open-create-cycle"]')
                .trigger('click');
            expect(reload).toHaveBeenCalledWith(
                expect.objectContaining({ only: ['opening'] }),
            );
            reload.mock.calls[0][0].onNetworkError();
            await nextTick();
            expect(
                wrapper
                    .getComponent({ name: 'CycleCreateDialog' })
                    .props('loadFailed'),
            ).toBe(true);
            const dialog = () =>
                wrapper.getComponent({ name: 'CycleCreateDialog' });
            expect(dialog().props('opening')).toBeNull();
            const delivered = {
                referenceCycleId: null,
                suggestedPickupDate: '2026-11-12',
                weekday: 4,
                producers: [],
            };
            reload.mock.calls[0][0].onSuccess({
                props: { opening: delivered },
            });
            await nextTick();
            expect(dialog().props('opening')).toStrictEqual(delivered);
            await dialog().vm.$emit('close');
            await nextTick();
            expect(dialog().props('opening')).toBeNull();
        } finally {
            wrapper.unmount();
        }
    });

    it('ignores a late reading of a closed or replaced opening (A12)', async () => {
        reload.mockClear();
        HTMLDialogElement.prototype.showModal = function () {
            this.open = true;
        };
        HTMLDialogElement.prototype.close = function () {
            this.open = false;
        };
        const wrapper = mount(Index, {
            props: {
                cycles: [],
                producers: [],
                pickupWeekday: 4,
                pendingCollections: {},
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        const dialog = () =>
            wrapper.getComponent({ name: 'CycleCreateDialog' });
        const stale = {
            referenceCycleId: null,
            suggestedPickupDate: '2026-11-05',
            weekday: 4,
            producers: [],
        };
        const fresh = { ...stale, suggestedPickupDate: '2026-11-12' };
        try {
            await wrapper
                .get('[data-test="open-create-cycle"]')
                .trigger('click');
            await dialog().vm.$emit('close');
            await wrapper
                .get('[data-test="open-create-cycle"]')
                .trigger('click');
            expect(reload).toHaveBeenCalledTimes(2);

            reload.mock.calls[0][0].onSuccess({ props: { opening: stale } });
            reload.mock.calls[0][0].onNetworkError();
            await nextTick();
            expect(dialog().props('opening')).toBeNull();
            expect(dialog().props('loadFailed')).toBe(false);

            reload.mock.calls[1][0].onSuccess({ props: { opening: fresh } });
            await nextTick();
            expect(dialog().props('opening')).toStrictEqual(fresh);

            // A reading that ends after the dialog closed does not seed the next one either.
            await dialog().vm.$emit('close');
            reload.mock.calls[1][0].onSuccess({ props: { opening: stale } });
            await nextTick();
            expect(dialog().props('opening')).toBeNull();
        } finally {
            wrapper.unmount();
        }
    });

    it('asks for the producer being added only when its dialog opens, and ignores a stale answer', async () => {
        reload.mockClear();
        HTMLDialogElement.prototype.showModal = function () {
            this.open = true;
        };
        HTMLDialogElement.prototype.close = function () {
            this.open = false;
        };
        const cycle = {
            id: 'cycle',
            pickupDate: '2026-11-07',
            cancelled: false,
            closed: false,
            settled: false,
            participants: [],
        };
        const wrapper = mount(Index, {
            props: {
                cycles: [cycle],
                producers: [{ id: 'grower', name: 'Hort', products: [] }],
                pickupWeekday: 6,
                pendingCollections: {},
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        const dialog = () =>
            wrapper.getComponent({ name: 'CycleAddProducerDialog' });
        const stale = [
            {
                id: 'a',
                name: 'A',
                unit: 'kg',
                active: true,
                selected: true,
                new: false,
            },
        ];
        const fresh = [{ ...stale[0], id: 'b' }];
        try {
            expect(reload).not.toHaveBeenCalled();
            await wrapper
                .get('[data-test="add-cycle-grower"]')
                .trigger('click');
            expect(reload).toHaveBeenCalledWith(
                expect.objectContaining({
                    only: ['participant'],
                    preserveUrl: true,
                    data: {
                        participant_cycle: 'cycle',
                        participant_producer: 'grower',
                    },
                }),
            );
            await dialog().vm.$emit('close');
            await wrapper
                .get('[data-test="add-cycle-grower"]')
                .trigger('click');

            reload.mock.calls[0][0].onSuccess({
                props: { participant: stale },
            });
            reload.mock.calls[0][0].onHttpException();
            await nextTick();
            expect(dialog().props('products')).toBeNull();
            expect(dialog().props('loadFailed')).toBe(false);

            reload.mock.calls[1][0].onSuccess({
                props: { participant: fresh },
            });
            await nextTick();
            expect(dialog().props('products')).toStrictEqual(fresh);
            expect(dialog().props('open')).toBe(true);
        } finally {
            wrapper.unmount();
        }
    });

    it('keeps cycle cancellation separate from producer cutoff management', async () => {
        HTMLDialogElement.prototype.showModal = function () {
            this.open = true;
        };
        const wrapper = mount(Index, {
            props: {
                cycles: [
                    {
                        id: 'cycle',
                        pickupDate: '2026-11-07',
                        cancelled: false,
                        closed: false,
                        settled: false,
                        participants: [
                            {
                                producerId: 'baker',
                                producerName: 'Forn',
                                participating: true,
                                cutoff: '2026-11-06T14:00:00',
                                open: true,
                                sent: false,
                                canSendManually: false,
                            },
                        ],
                    },
                ],
                producers: [{ id: 'baker', name: 'Forn', products: [] }],
                pickupWeekday: 6,
                pendingCollections: {},
            },
            global: { plugins: [{ install: installTranslations }] },
        });
        try {
            const cycleTrigger = wrapper.get('[data-test="manage-cycle"]');
            const producerTrigger = wrapper.get(
                '[data-test="manage-cycle-baker"]',
            );
            expect(cycleTrigger.text()).toBe('');
            expect(cycleTrigger.attributes('aria-label')).toBe(
                'Gestiona el cicle del 07/11/2026',
            );
            expect(producerTrigger.text()).toBe('');
            expect(producerTrigger.attributes('aria-label')).toBe(
                'Gestiona Forn · 07/11/2026',
            );
            await cycleTrigger.trigger('click');
            expect(wrapper.find('#cutoff-date').exists()).toBe(false);
            expect(wrapper.text()).not.toContain('Tanca ara');
            expect(wrapper.get('[data-test="cancel-cycle"]').text()).toBe(
                'Cancel·la el cicle',
            );
            await wrapper.get('[data-test="cancel-cycle"]').trigger('click');
            expect(wrapper.text()).toContain('Aquesta acció no es pot desfer.');
            expect(
                wrapper.find('[data-test="confirm-cancel-cycle"]').exists(),
            ).toBe(true);
            await producerTrigger.trigger('click');
            expect(
                wrapper.get<HTMLInputElement>('#cutoff-date').element.value,
            ).toBe('2026-11-06');
            expect(
                wrapper.get<HTMLInputElement>('#cutoff-time').element.value,
            ).toBe('14:00');
            expect(wrapper.text()).toContain('Tanca ara');
            expect(wrapper.find('[data-test="cancel-cycle"]').exists()).toBe(
                false,
            );
        } finally {
            wrapper.unmount();
            vi.restoreAllMocks();
        }
    });

    it('keeps closed history visible without cycle editing actions', async () => {
        const app = createSSRApp(Index, {
            cycles: [
                {
                    id: 'cycle',
                    pickupDate: '2026-11-07',
                    cancelled: false,
                    closed: true,
                    settled: false,
                    participants: [
                        {
                            producerId: 'baker',
                            producerName: 'Forn',
                            participating: true,
                            cutoff: null,
                            open: false,
                        },
                    ],
                },
            ],
            producers: [{ id: 'grower', name: 'Hort', products: [] }],
            pickupWeekday: 6,
            pendingCollections: { cycle: 2 },
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).toContain('Recollida del 07/11/2026');
        expect(html).toContain('Tancat');
        expect(html).toContain('data-test="summary-cycle"');
        expect(html).not.toContain('data-test="manage-cycle"');
        expect(html).not.toContain('data-test="add-cycle-grower"');
        expect(html).toContain('<dialog');
        expect(html).toMatch(
            /data-test="pending-collections"[^>]*>Recollides pendents: 2</,
        );
    });

    it('offers per-producer management and an add-producer button that opens its dialog for open cycles', async () => {
        const app = createSSRApp(Index, {
            cycles: [
                {
                    id: 'cycle',
                    pickupDate: '2026-11-07',
                    cancelled: false,
                    closed: false,
                    settled: false,
                    participants: [
                        {
                            producerId: 'baker',
                            producerName: 'Forn',
                            participating: true,
                            cutoff: null,
                            open: true,
                        },
                    ],
                },
            ],
            producers: [
                { id: 'baker', name: 'Forn', products: [] },
                { id: 'grower', name: 'Hort', products: [] },
            ],
            pickupWeekday: 6,
            pendingCollections: {},
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).toContain('data-test="manage-cycle-baker"');
        expect(html).toContain('data-test="add-cycle-grower"');
        expect(html).toContain('sense tancament programat');
    });

    it('hides the add-producer form once the cycle is settled', async () => {
        const app = createSSRApp(Index, {
            cycles: [
                {
                    id: 'cycle',
                    pickupDate: '2026-11-07',
                    cancelled: false,
                    closed: false,
                    settled: true,
                    participants: [
                        {
                            producerId: 'baker',
                            producerName: 'Forn',
                            participating: true,
                            cutoff: null,
                            open: false,
                            sent: true,
                            canSendManually: false,
                        },
                    ],
                },
            ],
            producers: [{ id: 'grower', name: 'Hort', products: [] }],
            pickupWeekday: 6,
            pendingCollections: {},
        });
        installTranslations(app);
        const html = await renderToString(app);
        expect(html).not.toContain('data-test="add-cycle-grower"');
    });

    it('shows a Sent status on a producer whose order was sent (R12a)', async () => {
        const app = createSSRApp(Index, {
            cycles: [
                {
                    id: 'cycle',
                    pickupDate: '2026-11-07',
                    cancelled: false,
                    closed: false,
                    settled: false,
                    participants: [
                        {
                            producerId: 'baker',
                            producerName: 'Forn',
                            participating: true,
                            cutoff: null,
                            open: false,
                            sent: true,
                            canSendManually: false,
                        },
                        {
                            producerId: 'grower',
                            producerName: 'Hort',
                            participating: true,
                            cutoff: null,
                            open: false,
                            sent: false,
                            canSendManually: false,
                        },
                    ],
                },
            ],
            producers: [],
            pickupWeekday: 6,
            pendingCollections: {},
        });
        installTranslations(app);
        const html = await renderToString(app);
        const row = (id: string) =>
            html
                .split(`data-test="participant-cycle-${id}"`)[1]
                .split('</li>')[0];
        expect(row('baker')).toContain('Enviada');
        expect(row('grower')).not.toContain('Enviada');
    });
});
