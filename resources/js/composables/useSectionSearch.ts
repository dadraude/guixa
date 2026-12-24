import { useEventListener } from '@vueuse/core';
import { computed, inject, onMounted, provide, ref, shallowRef } from 'vue';
import type { ComputedRef, InjectionKey } from 'vue';
import { useSidebar } from '@/components/ui/sidebar';

type SectionSearchControl = {
    open: (control?: HTMLElement) => void;
    shortcutLabel: ComputedRef<string>;
};

const key: InjectionKey<SectionSearchControl> = Symbol('section-search');

// The mobile menu is a dialog too, but the search replaces it (006 D2).
const OTHER_DIALOGS = [
    '[role="dialog"]:not([data-mobile="true"])',
    '[role="alertdialog"]',
    'dialog[open]',
].join(',');

/** The dialog's open state, its shortcut and where focus goes when it closes. */
export function provideSectionSearch() {
    // The fallback is for specs that replace `AppShell` (usePilotTheme.spec.ts), where no sidebar provides context.
    const sidebar = useSidebar(null);
    const isOpen = ref(false);
    // Unknown until mounted, so server and browser render the same first markup.
    const isApple = shallowRef<boolean>();
    let returnTarget: HTMLElement | null = null;

    onMounted(() => {
        isApple.value = /Mac|iPhone|iPad/.test(window.navigator.userAgent);
    });

    // An open account or appearance menu would stay open and keep its hold on focus under the dialog, so it is
    // closed with its own Escape, and focus later returns to the control that opened it.
    function dismissMenu(): HTMLElement | null {
        const focused = document.activeElement as HTMLElement | null;
        const menu = focused?.closest('[role="menu"]');

        if (!focused || !menu) {
            return focused;
        }

        const opener = menu.getAttribute('aria-labelledby')!;
        focused.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        );

        return document.getElementById(opener);
    }

    // A pressed control is named by the caller: Safari does not focus a button on click.
    function open(control?: HTMLElement): void {
        returnTarget = control ?? dismissMenu();

        // The sheet's own control goes away with the menu, so focus returns to the menu's control.
        if (sidebar?.openMobile.value) {
            returnTarget = document.querySelector('[data-sidebar="trigger"]');
            sidebar.setOpenMobile(false);
        }

        isOpen.value = true;
    }

    function close(): void {
        isOpen.value = false;
    }

    const focusContent = () => document.getElementById('main-content')?.focus();

    function restoreFocus(event: Event): void {
        event.preventDefault();

        if (!returnTarget?.isConnected) {
            focusContent();
            return;
        }

        returnTarget.focus();
    }

    // A visit can end after the dialog has given focus back to an element of the page it replaced.
    function recoverFocus(): void {
        if (!returnTarget?.isConnected) {
            focusContent();
        }
    }

    useEventListener('keydown', (event: KeyboardEvent) => {
        const modifier = isApple.value ? event.metaKey : event.ctrlKey;

        // Shifted and Alt combinations belong to the browser, such as its console on Ctrl+Shift+K.
        if (
            // Autofill sends a keydown without a key.
            event.key?.toLowerCase() !== 'k' ||
            !modifier ||
            event.altKey ||
            event.shiftKey
        ) {
            return;
        }

        event.preventDefault();

        // A held shortcut would open and close the dialog over and over.
        if (event.repeat) {
            return;
        }

        if (isOpen.value) {
            close();
            return;
        }

        if (!document.querySelector(OTHER_DIALOGS)) {
            open();
        }
    });

    provide(key, {
        open,
        shortcutLabel: computed(() => {
            if (isApple.value === undefined) {
                return '';
            }

            return isApple.value ? '⌘K' : 'Ctrl K';
        }),
    });

    return { isOpen, close, restoreFocus, recoverFocus };
}

export function useSectionSearch(): SectionSearchControl {
    return inject(key)!;
}
