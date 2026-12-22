// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';
import FormSelect from '@/components/FormSelect.vue';
import MemberMoveDialog from './MemberMoveDialog.vue';

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');

    return {
        Form: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h(
                        'form',
                        attrs,
                        slots.default?.({
                            errors: { household_id: 'Pick another household' },
                            processing: false,
                        }),
                    ),
        }),
    };
});
vi.mock('laravel-vue-i18n', () => ({
    trans: (key: string, replacements: Record<string, string> = {}) =>
        Object.entries(replacements).reduce(
            (text, [name, value]) => text.replace(`:${name}`, value),
            key,
        ),
}));

const settle = async () => {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 10));
};

afterEach(() => {
    document.body.innerHTML = '';
});

describe('MemberMoveDialog', () => {
    it('holds today’s move form with its options and errors and closes on success', async () => {
        const wrapper = mount(MemberMoveDialog, {
            props: {
                open: true,
                member: {
                    accountId: 'pau',
                    name: 'Pau Puig',
                    email: 'pau@example.test',
                },
                households: [{ value: 'h2', label: 'Família Soler' }],
            } as never,
            attachTo: document.body,
        });
        await settle();
        const dialog = document.body.querySelector('[role="dialog"]')!;
        const form = dialog.querySelector('form')!;

        expect(form.getAttribute('action')).toContain(
            '/manage/accounts/pau/household',
        );
        const select = form.querySelector('[data-slot="select-trigger"]')!;
        expect(select.getAttribute('aria-label')).toBe('Move Pau Puig to');
        expect(select.getAttribute('aria-invalid')).toBe('true');
        expect(select.textContent).toContain('Família Soler');
        expect(wrapper.findComponent(FormSelect).props()).toMatchObject({
            name: 'household_id',
            required: true,
            defaultValue: 'h2',
        });
        expect(form.textContent).toContain('Pick another household');
        expect(
            form.querySelector('button[type="submit"]')!.textContent?.trim(),
        ).toBe('Move');

        form.dispatchEvent(new Event('success'));
        expect(wrapper.emitted('update:open')).toEqual([[false]]);
        wrapper.unmount();
    });

    it('ignores Escape, the overlay and × while its request runs, and closes again once it ends', async () => {
        const wrapper = mount(MemberMoveDialog, {
            props: {
                open: true,
                member: {
                    accountId: 'pau',
                    name: 'Pau Puig',
                    email: 'pau@example.test',
                },
                households: [{ value: 'h2', label: 'Família Soler' }],
            } as never,
            attachTo: document.body,
        });
        await settle();
        const form = document.body.querySelector('form')!;
        const attempts = () => {
            document.activeElement!.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'Escape',
                    bubbles: true,
                }),
            );
            document.body.dispatchEvent(
                new MouseEvent('pointerdown', { bubbles: true }),
            );
            document.body
                .querySelector<HTMLElement>('[data-slot="dialog-close"]')!
                .click();
        };

        form.dispatchEvent(new Event('start'));
        attempts();
        await settle();
        expect(wrapper.emitted('update:open')).toBeUndefined();

        form.dispatchEvent(new Event('finish'));
        attempts();
        await settle();
        expect(wrapper.emitted('update:open')?.[0]).toEqual([false]);
        wrapper.unmount();
    });
});
