// @vitest-environment jsdom
import { describe, expect, it } from 'vite-plus/test';
import { mount } from '@vue/test-utils';
import { installTranslations } from '@/lib/i18n';
import DangerZone from './DangerZone.vue';

describe('DangerZone', () => {
    it('is a section labelled «Danger zone» that holds its slot', () => {
        const wrapper = mount(DangerZone, {
            slots: { default: '<button>Deactivate</button>' },
            global: { plugins: [{ install: installTranslations }] },
        });

        const heading = wrapper.get('h2');
        expect(heading.text()).toBe('Zona de perill');
        expect(wrapper.get('section').attributes('aria-labelledby')).toBe(
            heading.attributes('id'),
        );
        expect(wrapper.get('button').text()).toBe('Deactivate');
    });
});
