import { describe, expect, it } from 'vite-plus/test';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import KeyFigures from './KeyFigures.vue';

const render = (figures: Record<string, unknown>[]) =>
    renderToString(createSSRApp(KeyFigures, { figures }));

describe('key figures', () => {
    it('omits null figures, shows zero, links a figure and writes attention as text', async () => {
        const html = await render([
            { key: 'a', label: 'Open baskets', value: 0 },
            { key: 'b', label: 'Missing', value: null },
            { key: 'c', label: 'Pending', value: 2, href: '/pending' },
            {
                key: 'd',
                label: 'Balanced',
                value: '1 of 2',
                attention: 'Not balanced',
            },
        ]);

        expect(html).toContain('Open baskets');
        expect(html).toContain('>0<');
        expect(html).not.toContain('Missing');
        expect(html).toContain('href="/pending"');
        expect(html).toContain('Not balanced');
    });

    it('shows at most three figures and nothing when none has a value', async () => {
        const many = await render(
            ['a', 'b', 'c', 'd'].map((key) => ({ key, label: key, value: 1 })),
        );

        expect(many.match(/data-test="figure-/g)).toHaveLength(3);
        expect(
            await render([{ key: 'a', label: 'A', value: undefined }]),
        ).not.toContain('<section');
    });
});
