// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { installTranslations } from '@/lib/i18n';
import ConfirmActionDialog from './ConfirmActionDialog.vue';

const settle = async () => {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
};
const dialogButton = (label: string) =>
    [
        ...document.body.querySelectorAll<HTMLElement>(
            '[role="dialog"] button',
        ),
    ].find((button) => button.textContent?.trim() === label)!;

const mountDialog = (
    props: {
        returnFocusTo?: () => HTMLElement | null;
        fallbackFocus?: () => HTMLElement | null;
        processing?: boolean;
    } = {},
) => {
    const open = ref(true);
    const onConfirm = vi.fn();
    const wrapper = mount(
        defineComponent({
            setup: () => () =>
                h('div', [
                    h('button', { id: 'opener' }, 'Opener'),
                    h('h2', { id: 'card-heading' }, 'Card'),
                    h(ConfirmActionDialog, {
                        open: open.value,
                        title: 'Remove Olive oil?',
                        description: 'The line leaves this basket.',
                        confirmLabel: 'Remove',
                        processing: props.processing,
                        returnFocusTo: props.returnFocusTo?.(),
                        fallbackFocus: props.fallbackFocus,
                        'onUpdate:open': (value: boolean) =>
                            (open.value = value),
                        onConfirm,
                    }),
                ]),
        }),
        {
            attachTo: document.body,
            global: { plugins: [{ install: installTranslations }] },
        },
    );

    return { wrapper, open, onConfirm };
};

afterEach(() => {
    document.body.innerHTML = '';
});

describe('ConfirmActionDialog', () => {
    it('opens with focus on Cancel and names the item and consequence (S32)', async () => {
        const { wrapper } = mountDialog();
        await settle();

        expect(document.activeElement?.textContent?.trim()).toBe('Cancel·la');
        expect(document.body.textContent).toContain('Remove Olive oil?');
        expect(document.body.textContent).toContain(
            'The line leaves this basket.',
        );
        wrapper.unmount();
    });

    it('closes on an overlay click without confirming and returns focus to the opener', async () => {
        const opener = document.createElement('button');
        document.body.append(opener);
        const { wrapper, open, onConfirm } = mountDialog({
            returnFocusTo: () => opener,
        });
        await settle();

        document.body
            .querySelector('[data-slot="dialog-overlay"]')!
            .dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        await settle();

        expect(open.value).toBe(false);
        expect(onConfirm).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(opener);
        wrapper.unmount();
    });

    it('leaves the opener in the Tab order and makes only the fallback focusable (D30)', async () => {
        const opener = document.createElement('button');
        document.body.append(opener);
        for (const close of ['cancel', 'escape'] as const) {
            const { wrapper, open } = mountDialog({
                returnFocusTo: () => opener,
            });
            await settle();
            if (close === 'cancel') dialogButton('Cancel·la').click();
            else
                document.dispatchEvent(
                    new KeyboardEvent('keydown', {
                        key: 'Escape',
                        bubbles: true,
                    }),
                );
            await settle();

            expect(open.value).toBe(false);
            expect(opener.hasAttribute('tabindex')).toBe(false);
            wrapper.unmount();
            document.body.innerHTML = '';
            document.body.append(opener);
        }

        const gone = document.createElement('button');
        const { wrapper, open } = mountDialog({
            returnFocusTo: () => gone,
            fallbackFocus: () => document.getElementById('card-heading'),
        });
        await settle();
        open.value = false;
        await settle();

        expect(document.getElementById('card-heading')?.tabIndex).toBe(-1);
        expect(gone.hasAttribute('tabindex')).toBe(false);
        wrapper.unmount();
    });

    it('cannot be dismissed while the request is in flight, by Cancel, Escape, overlay or ×', async () => {
        const { wrapper, open, onConfirm } = mountDialog({ processing: true });
        await settle();

        dialogButton('Cancel·la').click();
        document.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        );
        document.body
            .querySelector('[data-slot="dialog-overlay"]')!
            .dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        document.body
            .querySelector<HTMLElement>('[data-slot="dialog-close"]')!
            .click();
        await settle();

        expect(open.value).toBe(true);
        expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
        expect(onConfirm).not.toHaveBeenCalled();
        wrapper.unmount();
    });

    it('disables the destructive button while processing', async () => {
        const { wrapper } = mountDialog({ processing: true });
        await settle();

        expect(dialogButton('Remove').hasAttribute('disabled')).toBe(true);
        wrapper.unmount();
    });

    it('sends focus to the fallback heading when the opener is gone (D30)', async () => {
        const gone = document.createElement('button');
        const { wrapper, open } = mountDialog({
            returnFocusTo: () => gone,
            fallbackFocus: () => document.getElementById('card-heading'),
        });
        await settle();

        open.value = false;
        await settle();

        expect(document.activeElement?.id).toBe('card-heading');
        wrapper.unmount();
    });
});
