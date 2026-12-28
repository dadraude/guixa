// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import { installTranslations } from '@/lib/i18n';
import ActiveSwitch from './ActiveSwitch.vue';

async function render() {
    const wrapper = mount(ActiveSwitch, {
        props: { id: 'mel', name: 'Mel', active: true },
        global: { plugins: [installTranslations] },
    });
    await flushPromises();
    return {
        text: wrapper.text(),
        input: wrapper.get('input').attributes(),
    };
}

describe('ActiveSwitch', () => {
    it('names activation by default', async () => {
        const { text, input } = await render();

        expect(text).toBe('Actiu');
        expect(input['aria-label']).toBe('Desactiva: Mel');
        expect(input['data-test']).toBe('deactivate-mel');
    });
});
