// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import ResetPassword from './ResetPassword.vue';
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

// R25/R26 (T34): the card keeps its title, its single primary action, errors after their field and the busy lock.
describe('ResetPassword page', () => {
    const mountPage = () =>
        mount(ResetPassword, {
            props: {
                token: 'token',
                email: 'maria@example.test',
                passwordRules: 'minlength:12',
            } as never,
            global: { directives: { focus: {} } },
        });

    afterEach(resetFormState);

    it('titles the page and the auth shell heading', () => {
        expect(mountPage().get('title').text()).toBe('Reset password');
        expect(
            (ResetPassword as { layout?: { title: string } }).layout?.title,
        ).toBe('Reset password');
    });

    it('offers one primary action, the submit button', () => {
        const actions = primaryActions(mountPage());
        expect(actions).toHaveLength(1);
        expect(actions[0].attributes('data-test')).toBe(
            'reset-password-button',
        );
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it.each([
        ['email', 'Expired token.'],
        ['password', 'Too short.'],
        ['password_confirmation', 'No match.'],
    ])('shows the %s error after its field', (field, message) => {
        formState.errors = { [field]: message };
        expectErrorAfterField(mountPage(), field, message);
    });

    it('disables the submit button while the request is processing', () => {
        formState.processing = true;
        expect(
            mountPage()
                .get('[data-test="reset-password-button"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
