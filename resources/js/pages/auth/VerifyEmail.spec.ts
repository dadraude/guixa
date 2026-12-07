// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import VerifyEmail from './VerifyEmail.vue';
import {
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

// R25/R26 (T35): the card keeps its title, its single action, the sent notice and the busy lock.
describe('VerifyEmail page', () => {
    const mountPage = (verificationLinkSent = false) =>
        mount(VerifyEmail, { props: { verificationLinkSent } as never });

    afterEach(resetFormState);

    it('titles the page and the auth shell heading', () => {
        expect(mountPage().get('title').text()).toBe('Email verification');
        expect(
            (VerifyEmail as { layout?: { title: string } }).layout?.title,
        ).toBe('Email verification');
    });

    // No field and no primary fill here: resending is the one action, and the log-out button is styled as a link.
    it('offers one action, resending the verification email', () => {
        const wrapper = mountPage();
        expect(primaryActions(wrapper)).toHaveLength(0);
        const actions = wrapper.findAll('button.bg-secondary');
        expect(actions.map((action) => action.text())).toEqual([
            'Resend verification email',
        ]);
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it('announces a sent link only after one was sent', () => {
        expect(mountPage().find('.pilot-status').exists()).toBe(false);
        expect(mountPage(true).get('.pilot-status').text()).toContain(
            'A new verification link has been sent',
        );
    });

    it('disables the button while the request is processing', () => {
        formState.processing = true;
        expect(mountPage().get('button').attributes('disabled')).toBeDefined();
    });
});
