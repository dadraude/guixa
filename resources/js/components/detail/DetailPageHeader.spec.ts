// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import DetailPageHeader from './DetailPageHeader.vue';

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');

    return {
        Link: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h('a', attrs, slots.default?.()),
        }),
    };
});

const props = {
    breadcrumbs: [
        { title: 'Receptions', href: '/receptions' },
        { title: 'Reception: Baker', href: '' },
    ],
    title: 'Reception: Baker',
    context: 'Pickup 7/11/2026',
};

const render = async (
    slots: Record<string, () => unknown> = {},
    extra = {},
) => {
    const container = document.createElement('div');
    container.innerHTML = await renderToString(
        createSSRApp({
            render: () =>
                h(DetailPageHeader, { ...props, ...extra }, slots as never),
        }),
    );

    return container;
};

describe('detail page header', () => {
    it('renders the breadcrumb, the only H1, the status and the context line', async () => {
        const header = await render(
            {},
            {
                status: {
                    label: 'Validated',
                    tone: 'success',
                    test: 'validated',
                },
            },
        );

        expect(header.querySelectorAll('h1')).toHaveLength(1);
        expect(
            header.querySelector('nav[aria-label="breadcrumb"]'),
        ).not.toBeNull();
        expect(
            header.querySelector('[data-test="validated"]')?.textContent,
        ).toContain('Validated');
        expect(
            header.querySelector('.detail-header-context')?.textContent,
        ).toBe('Pickup 7/11/2026');
    });

    it('renders no actions area without a primary or More, and More only when it has items', async () => {
        expect(
            (await render()).querySelector('.detail-header-actions'),
        ).toBeNull();

        const withPrimary = await render({
            primary: () => h('div', { 'data-test': 'primary' }),
        });
        expect(
            withPrimary.querySelector('[data-test="more-actions"]'),
        ).toBeNull();
        expect(
            withPrimary.querySelectorAll('.detail-header-actions > *'),
        ).toHaveLength(1);

        const withMore = await render({ more: () => h('span', 'item') });
        expect(
            withMore.querySelector('[data-test="more-actions"]'),
        ).not.toBeNull();
    });
});
