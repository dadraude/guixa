// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import ForgotPassword from './ForgotPassword.vue';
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
describe('ForgotPassword page', () => {
    const mountPage = () =>
        mount(ForgotPassword, {
            props: {} as never,
            global: { directives: { focus: {} } },
        });

    afterEach(resetFormState);

    it('titles the page and the auth shell heading', () => {
        expect(mountPage().get('title').text()).toBe('Forgot password');
        expect(
            (ForgotPassword as { layout?: { title: string } }).layout?.title,
        ).toBe('Forgot password');
    });

    it('offers one primary action, the submit button', () => {
        const actions = primaryActions(mountPage());
        expect(actions).toHaveLength(1);
        expect(actions[0].attributes('data-test')).toBe(
            'email-password-reset-link-button',
        );
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it.each([['email', 'Bad email.']])(
        'shows the %s error after its field',
        (field, message) => {
            formState.errors = { [field]: message };
            expectErrorAfterField(mountPage(), field, message);
        },
    );

    it('disables the submit button while the request is processing', () => {
        formState.processing = true;
        expect(
            mountPage()
                .get('[data-test="email-password-reset-link-button"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
