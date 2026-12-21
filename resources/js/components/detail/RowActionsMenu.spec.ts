// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { installTranslations } from '@/lib/i18n';
import { useConfirmedAction } from '@/composables/useConfirmedAction';
import ConfirmActionDialog from './ConfirmActionDialog.vue';
import RowActionsMenu from './RowActionsMenu.vue';

const settle = async () => {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
};
const global = { plugins: [{ install: installTranslations }] };
const items = [{ key: 'remove', label: 'Remove', destructive: true }];
const trigger = () =>
    document.body.querySelector<HTMLElement>('[data-test="row-actions"]')!;
const menuItems = () => [
    ...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
];
const key = (target: Element, name: string) =>
    target.dispatchEvent(
        new KeyboardEvent('keydown', { key: name, bubbles: true }),
    );

// The parent the line components' consumers write: menu item -> confirm dialog.
const mountRow = () => {
    const run = vi.fn();
    const atSelect = { menuOpen: true };
    const wrapper = mount(
        defineComponent({
            setup() {
                const action = useConfirmedAction(run, ref(false));

                return () =>
                    h('div', [
                        h(RowActionsMenu, {
                            name: 'Olive oil',
                            items,
                            onSelect: (
                                _key: string,
                                opener: HTMLElement | null,
                            ) => {
                                atSelect.menuOpen =
                                    opener?.getAttribute('aria-expanded') ===
                                    'true';
                                action.ask(opener);
                            },
                        }),
                        h(ConfirmActionDialog, {
                            open: action.open.value,
                            title: 'Remove Olive oil?',
                            description: 'Consequence',
                            confirmLabel: 'Remove',
                            returnFocusTo: action.opener.value,
                            'onUpdate:open': action.setOpen,
                            onConfirm: action.confirm,
                        }),
                    ]);
            },
        }),
        { attachTo: document.body, global },
    );

    return { wrapper, run, atSelect };
};

afterEach(() => {
    document.body.innerHTML = '';
    document.body.style.pointerEvents = '';
});

describe('RowActionsMenu', () => {
    it('renders nothing when there are no items', () => {
        const wrapper = mount(RowActionsMenu, {
            props: { name: 'Olive oil', items: [] },
            global,
        });

        expect(wrapper.html()).toBe('<!--v-if-->');
    });

    it('names its trigger after the row and opens with Enter, Space or ArrowDown', async () => {
        for (const opening of ['Enter', ' ', 'ArrowDown']) {
            const { wrapper } = mountRow();
            expect(trigger().getAttribute('aria-label')).toBe(
                'Més accions per a Olive oil',
            );

            trigger().focus();
            key(trigger(), opening);
            await settle();

            expect(menuItems()).toHaveLength(1);
            wrapper.unmount();
            document.body.innerHTML = '';
        }
    });

    it('closes on Escape and returns focus to the trigger (R36)', async () => {
        const { wrapper } = mountRow();
        trigger().focus();
        key(trigger(), 'Enter');
        await settle();

        key(menuItems()[0], 'Escape');
        await settle();

        expect(menuItems()).toHaveLength(0);
        expect(document.activeElement).toBe(trigger());
        wrapper.unmount();
    });

    it('leaves the page clickable and focus on the trigger after the dialog it opened is cancelled (D32)', async () => {
        const { wrapper, run, atSelect } = mountRow();
        trigger().focus();
        key(trigger(), 'Enter');
        await settle();

        menuItems()[0].click();
        await settle();
        expect(atSelect.menuOpen).toBe(false);
        expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();

        [
            ...document.body.querySelectorAll<HTMLElement>(
                '[role="dialog"] button',
            ),
        ]
            .find((button) => button.textContent?.trim() === 'Cancel·la')!
            .click();
        await settle();

        expect(run).not.toHaveBeenCalled();
        expect(document.body.style.pointerEvents).not.toBe('none');
        expect(document.activeElement).toBe(trigger());
        wrapper.unmount();
    });

    it('moves between items with the arrow keys and styles a destructive item as such (R36)', async () => {
        const wrapper = mount(RowActionsMenu, {
            props: {
                name: 'Olive oil',
                items: [
                    { key: 'edit', label: 'Edit' },
                    { key: 'remove', label: 'Remove', destructive: true },
                ],
            },
            attachTo: document.body,
            global,
        });
        trigger().focus();
        key(trigger(), 'Enter');
        await settle();

        const [first, second] = menuItems();
        const at = () =>
            menuItems().findIndex((item) => item === document.activeElement);
        const seen = [at()];
        for (const name of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
            key(document.activeElement!, name);
            await settle();
            seen.push(at());
        }
        expect(seen).toEqual([0, 1, 1, 0]);
        expect(first.getAttribute('data-variant')).toBe('default');
        expect(second.getAttribute('data-variant')).toBe('destructive');
        wrapper.unmount();
    });
});
