// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';
import PasswordInput from './PasswordInput.vue';

vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// R6: the show/hide control is a keyboard stop right after its field, and its name says what it will do.
describe('password input', () => {
    const mountInput = () =>
        mount(PasswordInput, { global: { directives: { focus: {} } } });

    it('keeps the toggle in the tab order, after its field', () => {
        const wrapper = mountInput();
        const toggle = wrapper.get('button');

        expect(toggle.attributes('tabindex')).toBeUndefined();
        expect(
            wrapper
                .get('input')
                .element.compareDocumentPosition(toggle.element) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('shows and hides the password, naming the next action, without submitting', async () => {
        const wrapper = mountInput();
        const toggle = wrapper.get('button');
        const state = () => [
            wrapper.get('input').attributes('type'),
            toggle.attributes('aria-label'),
        ];

        expect(toggle.attributes('type')).toBe('button');
        expect(state()).toEqual(['password', 'Show password']);
        await toggle.trigger('click');
        expect(state()).toEqual(['text', 'Hide password']);
        await toggle.trigger('click');
        expect(state()).toEqual(['password', 'Show password']);
    });
});
