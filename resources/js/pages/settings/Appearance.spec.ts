// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import Appearance from './Appearance.vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import { pilotVariantFor } from '@/lib/pilotTheme';

vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then(
        (support) => support.inertiaDouble,
    ),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// R21/R25/R26/S25 (T36): the page points at the top-bar menu, which owns the three choices and the stored value.
describe('Appearance settings page', () => {
    afterEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('takes the landing identity, titled, and points to the theme menu without a control of its own', () => {
        const wrapper = mount(Appearance);
        expect(pilotVariantFor('settings/Appearance')).toBe('landing');
        expect(wrapper.get('title').text()).toBe('Appearance settings');
        expect(wrapper.text()).toContain(
            'Select the theme from the top-right menu.',
        );
        expect(wrapper.findAll('button, input, select')).toHaveLength(0);
    });

    it('offers light, dark and system and leaves the stored value untouched on opening', async () => {
        localStorage.setItem('appearance', 'dark');
        const wrapper = mount(AppearanceMenu, { attachTo: document.body });
        await wrapper
            .get('[data-test="appearance-trigger"]')
            .trigger('keydown', { key: 'Enter' });
        await flushPromises();
        const options = [
            ...document.querySelectorAll('[role="menuitemradio"]'),
        ];
        expect(options.map((option) => option.textContent?.trim())).toEqual([
            'Light',
            'Dark',
            'System',
        ]);
        expect(
            options.map((option) => option.getAttribute('aria-checked')),
        ).toEqual(['false', 'true', 'false']);
        expect(localStorage.getItem('appearance')).toBe('dark');
        wrapper.unmount();
    });
});
