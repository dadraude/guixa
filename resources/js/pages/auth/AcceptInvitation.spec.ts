// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import AcceptInvitation from './AcceptInvitation.vue';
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

// R25/R26 (T35): the form keeps its title, its single primary action, errors in place and the busy lock.
describe('AcceptInvitation page', () => {
    const mountPage = () =>
        mount(AcceptInvitation, {
            props: { token: 'token', passwordRules: 'minlength:12' } as never,
        });

    afterEach(resetFormState);

    it('titles the page and the auth shell heading', () => {
        expect(mountPage().get('title').text()).toBe('Set your password');
        expect(
            (AcceptInvitation as { layout?: { title: string } }).layout?.title,
        ).toBe('Set your password');
    });

    it('offers one primary action, the submit button', () => {
        const actions = primaryActions(mountPage());
        expect(actions).toHaveLength(1);
        expect(actions[0].attributes('data-test')).toBe(
            'accept-invitation-button',
        );
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it.each([
        ['password', 'Bad password.'],
        ['password_confirmation', 'Passwords differ.'],
    ])('shows the %s error after its field', (field, message) => {
        formState.errors = { [field]: message };
        expectErrorAfterField(mountPage(), field, message);
    });

    // An expired or replaced link comes back as a domain refusal of the whole form.
    it('shows the expired link refusal before the fields', () => {
        formState.errors = { domain: 'The link has expired.' };
        const wrapper = mountPage();
        const refusal = wrapper
            .findAll('p.text-destructive')
            .find((error) => error.text() === 'The link has expired.')!;
        expect(
            refusal.element.compareDocumentPosition(
                wrapper.get('#password').element,
            ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('disables the submit button while the request is processing', () => {
        formState.processing = true;
        expect(
            mountPage()
                .get('[data-test="accept-invitation-button"]')
                .attributes('disabled'),
        ).toBeDefined();
    });
});
