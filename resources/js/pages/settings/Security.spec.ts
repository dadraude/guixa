// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import Security from './Security.vue';
import {
    expectErrorAfterField,
    formState,
    primaryActions,
    resetFormState,
} from '@/fixtures/rest-c4-landing-spec-support';
import { pilotVariantFor } from '@/lib/pilotTheme';

vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then((support) => ({
        ...support.inertiaDouble,
        router: {},
        useHttp: () => ({ submit: async () => [] }),
    })),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// R21/R25/R26/S25 (T37): the page takes the landing identity and keeps its title, single action, errors and busy lock.
describe('Security settings page', () => {
    const mountPage = (props: Record<string, unknown> = {}) =>
        mount(Security, {
            props: { passwordRules: 'minlength:12', ...props },
            global: {
                stubs: {
                    PasskeyRegister: true,
                    TwoFactorRecoveryCodes: true,
                    TwoFactorSetupModal: true,
                },
            },
        });

    afterEach(resetFormState);

    it('takes the landing identity under its own title', () => {
        expect(pilotVariantFor('settings/Security')).toBe('landing');
        expect(mountPage().get('title').text()).toBe('Security settings');
    });

    it('offers one primary action, saving the password', () => {
        const actions = primaryActions(mountPage());
        expect(actions.map((action) => action.text())).toEqual(['Save']);
        expect(actions[0].attributes('disabled')).toBeUndefined();
    });

    it('shows each password error after its own field', () => {
        formState.errors = {
            current_password: 'Wrong password',
            password: 'Too short',
            password_confirmation: 'No match',
        };
        const wrapper = mountPage();
        for (const [field, message] of Object.entries(formState.errors))
            expectErrorAfterField(wrapper, field, message);
    });

    it('disables Save while the request is processing', () => {
        formState.processing = true;
        expect(
            primaryActions(mountPage())[0].attributes('disabled'),
        ).toBeDefined();
    });

    it('shows the two-factor and passkey sections only to an account that can manage them', () => {
        const sectionTitles = (props: Record<string, unknown> = {}) =>
            mountPage(props)
                .findAll('h2')
                .map((title) => title.text());
        expect(sectionTitles()).toEqual(['Update password']);
        expect(
            sectionTitles({
                canManageTwoFactor: true,
                canManagePasskeys: true,
            }),
        ).toEqual(['Update password', 'Two-factor authentication', 'Passkeys']);
    });
});
