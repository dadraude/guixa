// @vitest-environment jsdom
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { usePage } from '@inertiajs/vue3';
import AppLayout from '@/layouts/AppLayout.vue';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'vue-sonner';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h, reactive } = await import('vue');
    const page = reactive({
        component: 'Dashboard',
        url: '/',
        props: { sidebarOpen: true },
    });
    const Link = defineComponent({
        props: { href: [String, Object] },
        setup(props, { slots }) {
            return () => h('a', { href: props.href }, slots.default?.());
        },
    });
    return { usePage: () => page, Link };
});

vi.mock('@/components/AppShell.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: { class: String },
            setup(props, { slots }) {
                return () =>
                    h(
                        'div',
                        { class: props.class, 'data-test': 'shell' },
                        slots.default?.(),
                    );
            },
        }),
    };
});

vi.mock('@/components/AppSidebar.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return { default: defineComponent({ setup: () => () => h('aside') }) };
});

vi.mock('@/components/AppSidebarHeader.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return { default: defineComponent({ setup: () => () => h('header') }) };
});

vi.mock('@/components/AppContent.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            setup:
                (_, { slots }) =>
                () =>
                    h('main', slots.default?.()),
        }),
    };
});

vi.mock('@/components/ui/sonner', async () => {
    const { defineComponent } = await import('vue');
    return { Toaster: defineComponent({ setup: () => () => null }) };
});

const Portal = defineComponent({
    setup() {
        return () =>
            h(
                Dialog,
                { open: true },
                {
                    default: () =>
                        h(DialogContent, null, {
                            default: () => h(DialogTitle, () => 'Scope probe'),
                        }),
                },
            );
    },
});

const SheetPortal = defineComponent({
    setup() {
        return () =>
            h(
                Sheet,
                { open: true },
                {
                    default: () =>
                        h(SheetContent, null, {
                            default: () => h(SheetTitle, () => 'Scope probe'),
                        }),
                },
            );
    },
});

describe('landing identity layout and portal', () => {
    const mountedWrappers: Array<{ unmount: () => void }> = [];

    beforeEach(() => {
        vi.spyOn(console, 'warn');
    });

    afterEach(async () => {
        for (const wrapper of mountedWrappers.splice(0)) wrapper.unmount();
        await nextTick();
        const warnings = vi.mocked(console.warn).mock.calls;
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        expect(
            warnings.some(
                ([message]) =>
                    typeof message === 'string' &&
                    message.includes(
                        'Non-function value encountered for default slot',
                    ),
            ),
        ).toBe(false);
    });

    const carries = (element: Element | null | undefined) =>
        element?.classList.contains('pilot-theme') === true &&
        element.classList.contains('landing');

    it('carries the identity on the shell, dialog and sheet portals', async () => {
        const page = usePage();
        page.component = 'Orders/Other';
        const wrapper = mount(AppLayout, {
            slots: { default: () => [h(Portal), h(SheetPortal)] },
        });
        mountedWrappers.push(wrapper);
        await nextTick();
        const shell = wrapper.get('[data-test="shell"]');
        const contents = [
            '[data-slot="dialog-content"]',
            '[data-slot="sheet-content"]',
        ];
        const backdrops = [
            '[data-slot="dialog-overlay"]',
            '[data-slot="sheet-overlay"]',
        ];

        expect(shell.classes()).toEqual(
            expect.arrayContaining(['pilot-theme', 'landing']),
        );
        for (const selector of contents)
            expect(carries(document.querySelector(selector)), selector).toBe(
                true,
            );
        for (const selector of backdrops)
            expect(
                document.querySelector(selector)?.classList,
                selector,
            ).toContain('pilot-theme');
    });

    it('leaves a portal outside any layout on neutral tokens', async () => {
        const wrapper = mount(Portal);
        mountedWrappers.push(wrapper);
        await nextTick();
        for (const selector of [
            '[data-slot="dialog-content"]',
            '[data-slot="dialog-overlay"]',
        ]) {
            const element = document.querySelector(selector);
            expect(element?.classList.contains('pilot-theme')).toBe(false);
            expect(element?.classList.contains('landing')).toBe(false);
        }
    });

    it('carries the identity on dropdown, submenu, tooltip and toaster content', async () => {
        const { Toaster: RealToaster } = await vi.importActual<
            typeof import('@/components/ui/sonner')
        >('@/components/ui/sonner');
        const Overlays = defineComponent({
            setup() {
                return () => [
                    h(DropdownMenu, { open: true }, () => [
                        h(DropdownMenuTrigger, () => 'Menu'),
                        h(DropdownMenuContent, null, () =>
                            h(DropdownMenuSub, { open: true }, () => [
                                h(DropdownMenuSubTrigger, () => 'More'),
                                h(DropdownMenuSubContent, () => 'Sub'),
                            ]),
                        ),
                    ]),
                    h(TooltipProvider, () =>
                        h(Tooltip, { open: true }, () => [
                            h(TooltipTrigger, () => 'Tip'),
                            h(TooltipContent, () => 'Tooltip body'),
                        ]),
                    ),
                    h(RealToaster),
                ];
            },
        });
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        usePage().component = 'Orders/Other';
        const wrapper = mount(AppLayout, {
            slots: { default: () => h(Overlays) },
        });
        mountedWrappers.push(wrapper);
        toast('Scope probe');
        await nextTick();
        await nextTick();
        const targets = {
            dropdown: '[data-slot="dropdown-menu-content"]',
            submenu: '[data-slot="dropdown-menu-sub-content"]',
            tooltip: '[data-slot="tooltip-content"]',
            toaster: '[data-sonner-toaster]',
        };
        // The toaster renders in place (not portalled), so it lives in the wrapper.
        const find = (selector: string) =>
            document.querySelector(selector) ??
            wrapper.element.querySelector(selector);
        // Some content is loaded asynchronously (reka-ui tooltips).
        await vi.waitFor(() => {
            for (const selector of Object.values(targets))
                expect(find(selector), selector).not.toBeNull();
        });

        for (const [name, selector] of Object.entries(targets))
            expect(carries(find(selector)), name).toBe(true);
    });
});
