// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { SignedInForms } from '@/fixtures/signed-in-forms';

const mounted: { unmount: () => void }[] = [];

afterEach(() => mounted.splice(0).forEach((wrapper) => wrapper.unmount()));

function mountForms() {
    const wrapper = mount(SignedInForms, { attachTo: document.body });
    mounted.push(wrapper);
    return wrapper;
}

async function refuseEmptyDraft(wrapper: ReturnType<typeof mountForms>) {
    await wrapper.get('#name').setValue('');
    await wrapper.get('[data-test="clear-producer"]').trigger('click');
    await wrapper.get('[data-test="product-form"]').trigger('submit');
    await flushPromises();
}

async function press(element: Element | null, key: string) {
    element?.dispatchEvent(
        new KeyboardEvent('keydown', { key, code: key, bubbles: true }),
    );
    // Reka defers focus moves and layer listeners to the next task.
    await new Promise((resolve) => setTimeout(resolve));
    await flushPromises();
}

describe('signed-in form controls (R46, S43)', () => {
    it('keeps help and errors associated and focuses the first invalid field on a refused submit', async () => {
        const wrapper = mountForms();

        await refuseEmptyDraft(wrapper);

        expect(document.activeElement?.id).toBe('name');
        for (const [field, message] of [
            ['name', 'Enter a product name.'],
            ['producer', 'Choose a producer.'],
        ]) {
            const control = wrapper.get(`#${field}`);
            expect(control.attributes('aria-invalid')).toBe('true');
            expect(control.attributes('aria-describedby')).toBe(
                `${field}-help ${field}-error`,
            );
            expect(wrapper.get(`#${field}-error[role="alert"]`).text()).toBe(
                message,
            );
        }
    });

    it('clears the producer error when Can Serra is chosen by keyboard, and Escape returns focus', async () => {
        const wrapper = mountForms();
        await refuseEmptyDraft(wrapper);
        const trigger = wrapper.get<HTMLButtonElement>('#producer').element;
        const popup = () =>
            document.querySelector('[data-slot="select-content"]');

        trigger.focus();
        await press(trigger, 'Enter');
        expect(popup()?.classList.contains('signed-in-form')).toBe(true);
        await press(document.activeElement, 'Escape');
        expect(popup()).toBeNull();
        expect(document.activeElement).toBe(trigger);

        await press(trigger, 'Enter');
        expect(document.activeElement?.textContent).toContain('Can Serra');
        await press(document.activeElement, 'Enter');

        expect(trigger.textContent).toContain('Can Serra');
        expect(trigger.getAttribute('aria-invalid')).toBeNull();
        expect(wrapper.find('#producer-error').exists()).toBe(false);
        expect(wrapper.find('#name-error').exists()).toBe(true);
    });

    it('does not submit a pending action again, for the button or the switch', async () => {
        const wrapper = mountForms();
        const form = wrapper.get('[data-test="product-form"]');
        const switchForm = wrapper.get('[data-test="switch-form"]');

        for (let attempt = 0; attempt < 2; attempt++) {
            await form.trigger('submit');
            await switchForm.trigger('submit');
        }

        expect(form.attributes('data-sent')).toBe('1');
        expect(form.attributes('aria-busy')).toBe('true');
        expect(
            wrapper.get('[data-test="save"]').attributes('disabled'),
        ).toBeDefined();
        expect(switchForm.attributes('data-sent')).toBe('1');
        expect(switchForm.get('input').attributes('disabled')).toBeDefined();
    });
});
