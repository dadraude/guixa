// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import ConfirmPassword from './ConfirmPassword.vue';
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
vi.mock('@/components/PasskeyVerify.vue', () => ({
    default: { render: () => null },
}));

// R25/R26 (T35): the card keeps its title, its single primary action, the error after its field and the busy lock.
describe('ConfirmPassword page', () => {
    const mountPage = () => mount(ConfirmPassword);

    afterEach(resetFormState);

    it('titles the page and the auth shell heading', () => {
        expect(mountPage().get('title').text()).toBe('Confirm password');
        expect(
            (ConfirmPassword as { layout?: { title: string } }).layout?.title,
        ).toBe('Confirm password');
    });

    it('offers one primary action, the confirm button', () => {
        const actions = primaryActions(mountPage());
        expect(actions).toHaveLength(1);
        expect(actions[0].attributes('data-test')).toBe(
            'confirm-password-button',
        );
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it('shows the password error after its labelled field', () => {
        formState.errors = { password: 'Bad password.' };
        const wrapper = mountPage();
        expect(wrapper.get<HTMLLabelElement>('label').element.htmlFor).toBe(
            'password',
        );
        expectErrorAfterField(wrapper, 'password', 'Bad password.');
    });

    it('disables the confirm button while the request is processing', () => {
        formState.processing = true;
        expect(
            mountPage()
                .get('[data-test="confirm-password-button"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
