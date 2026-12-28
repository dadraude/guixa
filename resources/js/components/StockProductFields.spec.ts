import { describe, expect, it } from 'vite-plus/test';
import { createSSRApp } from 'vue';
import type { Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import StockProductFields from '@/components/StockProductFields.vue';
import WeeklyProductFields from '@/components/WeeklyProductFields.vue';
import { installTranslations } from '@/lib/i18n';

async function fieldOrder(component: Component) {
    const app = createSSRApp(component, {
        errors: {},
        processing: false,
        submitLabel: 'Save',
    });
    installTranslations(app);
    const html = await renderToString(app);
    return [...html.matchAll(/<input[^>]*\sid="([^"]+)"/g)].map(([, id]) => id);
}

describe('product field order', () => {
    it.each([
        ['stock edit', StockProductFields],
        ['the weekly forms', WeeklyProductFields],
    ])(
        'keeps containers after the variable checkbox in %s',
        async (_, form) => {
            expect(await fieldOrder(form)).toEqual([
                'name',
                'unit',
                'price',
                'variable',
                'containers_per_unit',
            ]);
        },
    );
});
