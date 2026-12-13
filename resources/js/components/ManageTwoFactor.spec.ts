// @vitest-environment jsdom
import type { VueWrapper } from '@vue/test-utils';
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import ManageTwoFactor from './ManageTwoFactor.vue';
import { inertiaDouble } from '@/fixtures/rest-c4-landing-spec-support';

vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then((support) => ({
        ...support.inertiaDouble,
        useHttp: () => ({
            submit: async () => ({ svg: '<svg />', secretKey: 'SETUPKEY' }),
        }),
    })),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// jsdom has no layout, media queries or scrolling; the dialog uses all three.
Element.prototype.scrollIntoView = () => {};
vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
}));

// R6/R25 (005 acceptance review F3): the setup dialog names its copy button and gives focus back.
describe('ManageTwoFactor setup dialog', () => {
    let wrapper: VueWrapper;

    const enable = async () => {
        wrapper = mount(ManageTwoFactor, {
            attachTo: document.body,
            props: { canManageTwoFactor: true },
        });
        wrapper.get<HTMLButtonElement>('button[type="submit"]').element.focus();
        wrapper.findComponent(inertiaDouble.Form).vm.$emit('success');
        await flushPromises();
        return new DOMWrapper(
            document.querySelector('[data-slot="dialog-content"]')!,
        );
    };

    // Unmounting also clears the composable's module-level setup data.
    afterEach(() => {
        wrapper.unmount();
        document.body.innerHTML = '';
    });

    it('names the button that copies the setup key', async () => {
        const dialog = await enable();
        expect(dialog.find('[aria-label="Copy setup key"]').exists()).toBe(
            true,
        );
    });

    it('moves focus to Continue setup when Escape closes the dialog', async () => {
        const dialog = await enable();
        await dialog.trigger('keydown', { key: 'Escape' });
        await flushPromises();
        await new Promise((resolve) => setTimeout(resolve));
        const resume = wrapper.get('button');
        expect(resume.text()).toBe('Continue setup');
        expect(document.activeElement).toBe(resume.element);
    });
});
