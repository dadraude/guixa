// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import Login from './Login.vue';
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

// R25/R26 (T34): the card keeps its title, its single primary action, errors after their field and the busy lock.
describe('Login page', () => {
    const mountPage = () =>
        mount(Login, {
            props: { canResetPassword: true } as never,
            global: { directives: { focus: {} } },
        });

    afterEach(resetFormState);

    it('titles the page and the auth shell heading', () => {
        expect(mountPage().get('title').text()).toBe('Log in');
        expect((Login as { layout?: { title: string } }).layout?.title).toBe(
            'Log in to your account',
        );
    });

    // R6: the tab order is the document order, which is the reading order.
    it('forces no tab order on any control', () => {
        const forced = mountPage()
            .findAll('[tabindex]:not([aria-hidden="true"])')
            .filter((element) => element.attributes('tabindex') !== '0');
        expect(forced.map((element) => element.html())).toEqual([]);
    });

    it('offers one primary action, the submit button', () => {
        const actions = primaryActions(mountPage());
        expect(actions).toHaveLength(1);
        expect(actions[0].attributes('data-test')).toBe('login-button');
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it.each([
        ['email', 'Bad email.'],
        ['password', 'Bad password.'],
    ])('shows the %s error after its field', (field, message) => {
        formState.errors = { [field]: message };
        expectErrorAfterField(mountPage(), field, message);
    });

    it('disables the submit button while the request is processing', () => {
        formState.processing = true;
        expect(
            mountPage()
                .get('[data-test="login-button"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
