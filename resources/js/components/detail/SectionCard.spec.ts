// @vitest-environment jsdom
import { describe, expect, it } from 'vite-plus/test';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import SectionCard from './SectionCard.vue';

describe('section card', () => {
    it('is a section named by its H2, with the meta and action slots and the count', async () => {
        const container = document.createElement('div');
        container.innerHTML = await renderToString(
            createSSRApp({
                render: () =>
                    h(
                        SectionCard,
                        { title: 'Bread', count: 3 },
                        {
                            meta: () =>
                                h('span', { 'data-test': 'meta' }, 'Balanced'),
                            action: () => h('button', 'Manage'),
                            default: () => h('p', 'Body'),
                        },
                    ),
            }),
        );

        const section = container.querySelector('section');
        const heading = section?.querySelector('h2');

        expect(heading?.textContent).toContain('Bread');
        expect(heading?.textContent).toContain('(3)');
        expect(section?.getAttribute('aria-labelledby')).toBe(heading?.id);
        expect(section?.querySelector('[data-test="meta"]')).not.toBeNull();
        expect(
            section?.querySelector('.detail-section-action button'),
        ).not.toBeNull();
    });

    it('renders no action container without the slot', async () => {
        const html = await renderToString(
            createSSRApp(SectionCard, { title: 'Rye' }),
        );

        expect(html).not.toContain('detail-section-action');
        expect(html).not.toContain('detail-section-count');
    });
});
