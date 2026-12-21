import { describe, expect, it } from 'vite-plus/test';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import PageTabs from './PageTabs.vue';

// R34: tabs link sibling pages, so there is no tab role, panel or button.
describe('page tabs', () => {
    it('renders links only with one aria-current', async () => {
        const html = await renderToString(
            createSSRApp(PageTabs, {
                label: 'Sections',
                tabs: [
                    { key: 'a', label: 'Household', href: '/a', current: true },
                    { key: 'b', label: 'Wallet', href: '/b' },
                ],
            }),
        );

        expect(html).toContain(
            '<nav class="detail-tabs" aria-label="Sections"',
        );
        expect(html.match(/<a /g)).toHaveLength(2);
        expect(html.match(/aria-current="page"/g)).toHaveLength(1);
        expect(html).not.toMatch(/<button|role="tab/);
    });
});
