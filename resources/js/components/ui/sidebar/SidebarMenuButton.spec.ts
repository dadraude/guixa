// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { flushPromises, mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import Sidebar from './Sidebar.vue';
import SidebarMenuButton from './SidebarMenuButton.vue';
import SidebarProvider from './SidebarProvider.vue';
import SidebarTrigger from './SidebarTrigger.vue';

vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

const Shell = defineComponent({
    props: { defaultOpen: { type: Boolean, default: true } },
    setup: (props) => () =>
        h(SidebarProvider, { defaultOpen: props.defaultOpen }, () => [
            h(SidebarTrigger),
            h(Sidebar, { collapsible: 'icon' }, () =>
                h(SidebarMenuButton, { tooltip: 'Inici' }, () => 'Inici'),
            ),
        ]),
});

let wrapper: VueWrapper | undefined;

async function mountShell(viewport: 'mobile' | 'desktop', defaultOpen = true) {
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({
            matches: viewport === 'mobile',
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        })),
    );
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    wrapper = mount(Shell, {
        props: { defaultOpen },
        attachTo: document.body,
    });
    await flushPromises();
}

const find = (selector: string) =>
    document.body.querySelector<HTMLElement>(selector);

async function focusEntry() {
    find('[data-sidebar="menu-button"]')!.focus();
    await flushPromises();
}

async function pressEscape() {
    document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await flushPromises();
}

afterEach(() => {
    wrapper?.unmount();
    document.body.innerHTML = '';
    document.cookie = 'sidebar_state=; path=/; max-age=0';
    vi.unstubAllGlobals();
});

describe('sidebar menu button with a tooltip', () => {
    it('closes the mobile sheet with one Escape from an entry with a tooltip', async () => {
        await mountShell('mobile');
        find('[data-sidebar="trigger"]')!.click();
        await flushPromises();
        await focusEntry();
        expect(document.activeElement?.textContent).toBe('Inici');

        await pressEscape();

        expect(find('[data-mobile="true"]')).toBeNull();
    });

    it('keeps the tooltip of a collapsed desktop entry on focus and closes it on Escape', async () => {
        await mountShell('desktop', false);

        await focusEntry();
        const tooltip = find('[data-slot="tooltip-content"]');
        expect(tooltip?.textContent).toContain('Inici');
        expect(tooltip?.hidden).toBe(false);

        await pressEscape();

        expect(find('[data-slot="tooltip-content"]')).toBeNull();
    });
});
