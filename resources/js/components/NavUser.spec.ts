// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent, h, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { SidebarProvider } from '@/components/ui/sidebar';
import { providePilotVariant } from '@/composables/usePilotTheme';
import { installTranslations } from '@/lib/i18n';
import type { PilotVariant } from '@/lib/pilotTheme';
import NavUser from './NavUser.vue';

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent } = await import('vue');
    return {
        // The menu is closed on render, so neither is ever used.
        Link: defineComponent({ render: () => null }),
        router: {},
        usePage: () => ({
            props: {
                auth: {
                    user: { name: 'Marta Puig', email: 'marta@example.test' },
                },
            },
        }),
    };
});

async function accountButton(variant: PilotVariant | null): Promise<Element> {
    const Shell = defineComponent({
        setup() {
            providePilotVariant(ref(variant));
            return () => h(SidebarProvider, null, () => h(NavUser));
        },
    });
    const app = createSSRApp(Shell);
    installTranslations(app);
    const root = document.createElement('div');
    root.innerHTML = await renderToString(app);
    return root.querySelector('[data-test="sidebar-menu-button"]')!;
}

// What a button is called: an explicit label wins over the text it holds, shown or not.
const nameOf = (button: Element) =>
    button.getAttribute('aria-label') ?? button.textContent?.trim();

describe('account button', () => {
    it('names the account button after the user on a landing page, so the name stays when only the avatar shows', async () => {
        expect(nameOf(await accountButton('landing'))).toBe('Marta Puig');
    });

    it('leaves the account button unlabelled on a page without the landing variant', async () => {
        const button = await accountButton(null);

        expect(button.hasAttribute('aria-label')).toBe(false);
        expect(nameOf(button)).toBe('MPMarta Puig');
    });
});
