// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import FormInput from './FormInput.vue';

describe('FormInput', () => {
    it('keeps the label, hint and typed value when a field error appears and clears', async () => {
        const wrapper = mount(FormInput, {
            props: { id: 'price', label: 'Price', describedBy: 'price-hint' },
            attrs: { name: 'price', required: true, inputmode: 'decimal' },
            slots: { default: '<p id="price-hint">EUR</p>' },
        });
        const input = wrapper.get('input');
        expect(input.element.labels?.[0].textContent).toBe('Price');
        expect(input.element.required).toBe(true);
        expect(input.element.name).toBe('price');
        expect(input.element.inputMode).toBe('decimal');
        expect(input.attributes('aria-describedby')).toBe('price-hint');
        await input.setValue('2.555');
        await wrapper.setProps({ error: 'Use two decimals' });
        expect(input.attributes('aria-invalid')).toBe('true');
        expect(input.attributes('aria-describedby')).toBe(
            'price-hint price-error',
        );
        expect(wrapper.get('#price-error[role="alert"]').text()).toBe(
            'Use two decimals',
        );
        await wrapper.setProps({ error: undefined });
        expect(input.attributes('aria-invalid')).toBeUndefined();
        expect(input.attributes('aria-describedby')).toBe('price-hint');
        expect(wrapper.find('#price-error').exists()).toBe(false);
        expect(input.element.value).toBe('2.555');
    });
});
