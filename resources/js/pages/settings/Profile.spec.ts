// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import Profile from './Profile.vue';
import {
    expectErrorAfterField,
    formState,
    primaryActions,
    resetFormState,
} from '@/fixtures/rest-c4-landing-spec-support';
import { pilotVariantFor } from '@/lib/pilotTheme';

const account = vi.hoisted(() => ({
    name: 'Maria Soler',
    email: 'maria@example.test',
    email_verified_at: null as string | null,
}));

vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then((support) => ({
        ...support.inertiaDouble,
        usePage: () => ({
            props: { auth: { user: account }, mustVerifyEmail: true },
        }),
    })),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// R21/R25/R26/S25 (T36): the page takes the landing identity and keeps its title, single action, errors and busy lock.
describe('Profile settings page', () => {
    const mountPage = (verificationLinkSent = false) =>
        mount(Profile, {
            props: { verificationLinkSent },
            global: { stubs: { DeleteUser: true } },
        });

    afterEach(() => {
        resetFormState();
        account.email_verified_at = null;
    });

    it('takes the landing identity, titled and prefilled from the account', () => {
        const wrapper = mountPage();
        expect(pilotVariantFor('settings/Profile')).toBe('landing');
        expect(wrapper.get('title').text()).toBe('Profile settings');
        expect(wrapper.get<HTMLInputElement>('#name').element.value).toBe(
            account.name,
        );
        expect(wrapper.get<HTMLInputElement>('#email').element.value).toBe(
            account.email,
        );
    });

    it('offers one primary action, saving the profile', () => {
        const actions = primaryActions(mountPage());
        expect(actions.map((action) => action.text())).toEqual(['Save']);
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it('shows each profile error after its own field', () => {
        formState.errors = { name: 'Bad name', email: 'Taken email' };
        const wrapper = mountPage();
        expectErrorAfterField(wrapper, 'name', 'Bad name');
        expectErrorAfterField(wrapper, 'email', 'Taken email');
    });

    it('disables Save while the request is processing', () => {
        formState.processing = true;
        expect(
            primaryActions(mountPage())[0].attributes('disabled'),
        ).toBeDefined();
    });

    it('offers re-sending and announces the sent link only while the email is unverified', () => {
        const resendLinks = (wrapper: ReturnType<typeof mountPage>) =>
            wrapper
                .findAll('a')
                .filter(
                    (link) =>
                        link.text() ===
                        'Click here to re-send the verification email.',
                );
        const unsent = mountPage();
        expect(resendLinks(unsent)).toHaveLength(1);
        expect(unsent.find('.pilot-status').exists()).toBe(false);
        expect(mountPage(true).get('.pilot-status').text()).toContain(
            'A new verification link has been sent',
        );

        account.email_verified_at = '2026-10-01T12:00:00Z';
        const verified = mountPage(true);
        expect(resendLinks(verified)).toHaveLength(0);
        expect(verified.find('.pilot-status').exists()).toBe(false);
    });
});
