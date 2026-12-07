// @vitest-environment jsdom
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import TwoFactorChallenge from './TwoFactorChallenge.vue';
import {
    formState,
    primaryActions,
    resetFormState,
} from '@/fixtures/rest-c4-landing-spec-support';

const setLayoutProps = vi.hoisted(() => vi.fn());
vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then((support) => ({
        ...support.inertiaDouble,
        setLayoutProps,
    })),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));
// The OTP library measures the real page; the page only hands it an id, a value and the busy lock.
vi.mock('@/components/ui/input-otp', () => ({
    InputOTP: {
        props: { disabled: Boolean },
        template: '<input id="otp" :disabled="disabled" />',
    },
    InputOTPGroup: { render: () => null },
    InputOTPSlot: { render: () => null },
}));

// R25/R26 (T35): both challenge forms keep their title, single primary action, error order and busy lock.
describe('TwoFactorChallenge page', () => {
    const mountPage = async (mode: 'code' | 'recovery') => {
        const wrapper = mount(TwoFactorChallenge, {
            global: { directives: { focus: {} } },
        });
        if (mode === 'recovery') {
            await wrapper.get('button[type="button"]').trigger('click');
            await flushPromises();
        }
        return wrapper;
    };

    afterEach(() => {
        resetFormState();
        setLayoutProps.mockClear();
    });

    it.each([
        ['code', 'Authentication code', '#otp', 'code'],
        [
            'recovery',
            'Recovery code',
            'input[name="recovery_code"]',
            'recovery_code',
        ],
    ] as const)(
        'titles the %s form, keeps one primary action and shows its error after its field',
        async (mode, title, field, errorKey) => {
            formState.errors = { [errorKey]: 'Bad code.' };
            const wrapper = await mountPage(mode);

            expect(wrapper.get('title').text()).toBe(
                'Two-factor authentication',
            );
            expect(setLayoutProps).toHaveBeenLastCalledWith(
                expect.objectContaining({ title }),
            );
            expect(primaryActions(wrapper).map((a) => a.text())).toEqual([
                'Continue',
            ]);
            const error = wrapper.get('p.text-destructive');
            expect(error.text()).toBe('Bad code.');
            expect(
                wrapper
                    .get(field)
                    .element.compareDocumentPosition(error.element) &
                    Node.DOCUMENT_POSITION_FOLLOWING,
            ).toBeTruthy();
        },
    );

    it.each(['code', 'recovery'] as const)(
        'disables the %s submit button while the request is processing',
        async (mode) => {
            formState.processing = true;
            const wrapper = await mountPage(mode);
            expect(
                primaryActions(wrapper)[0].attributes('disabled'),
            ).toBeDefined();
        },
    );
});
