// @vitest-environment jsdom
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import DeleteUser from './DeleteUser.vue';
import {
    expectErrorAfterField,
    formState,
    primaryActions,
    resetFormState,
} from '@/fixtures/rest-c4-landing-spec-support';

vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then(
        (support) => support.inertiaDouble,
    ),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// jsdom has no layout, and the dialog scrolls each focused control into view.
Element.prototype.scrollIntoView = () => {};

// R21/R25/R26/S25 (T36): deleting the account stays a destructive action, never a primary one.
describe('DeleteUser dialog', () => {
    const openDialog = async () => {
        const wrapper = mount(DeleteUser, {
            attachTo: document.body,
            global: { directives: { focus: {} } },
        });
        await wrapper.get('[data-test="delete-user-button"]').trigger('click');
        await flushPromises();
        const dialog = new DOMWrapper(
            document.querySelector('[data-slot="dialog-content"]')!,
        );
        return { wrapper, dialog };
    };

    afterEach(() => {
        resetFormState();
        document.body.innerHTML = '';
    });

    it('styles both delete actions as destructive and none as primary', async () => {
        const { wrapper, dialog } = await openDialog();
        const confirm = dialog.get('[data-test="confirm-delete-user-button"]');
        expect(
            wrapper.get('[data-test="delete-user-button"]').classes(),
        ).toContain('bg-destructive');
        expect(confirm.classes()).toContain('bg-destructive');
        expect(confirm.attributes('disabled')).toBeUndefined();
        expect(primaryActions(wrapper)).toHaveLength(0);
        expect(dialog.findAll('button.bg-primary')).toHaveLength(0);
    });

    it('shows a refused password after the password field', async () => {
        formState.errors = { password: 'Wrong password' };
        const { dialog } = await openDialog();
        expectErrorAfterField(dialog as never, 'password', 'Wrong password');
    });

    it('disables the confirming button while the request is processing', async () => {
        formState.processing = true;
        const { dialog } = await openDialog();
        expect(
            dialog
                .get('[data-test="confirm-delete-user-button"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
