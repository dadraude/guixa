import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import Welcome from './Welcome.vue';

vi.mock('@inertiajs/vue3', () => ({ Head: () => null }));
vi.mock('@/routes', () => ({
    login: () => ({ url: '/login' }),
    dashboard: () => ({ url: '/dashboard' }),
}));

async function render(user: { name: string } | null) {
    const app = createSSRApp(Welcome);
    app.config.globalProperties.$page = { props: { auth: { user } } };
    installTranslations(app, 'ca');
    return renderToString(app);
}

async function expectWelcome(user: { name: string } | null, href: string) {
    const html = await render(user);

    expect(html).toContain('welcome-page');
    expect(html).toContain('Alimentem el canvi.');
    expect(html).toContain('Accés de sòcies');
    expect(html).toContain(`href="${href}"`);
}

describe('Welcome page', () => {
    it('renders WelcomePage with the sign-in link for a guest (R26, R28, S24)', () =>
        expectWelcome(null, '/login'));

    it('renders WelcomePage with the dashboard link for a signed-in member (R26, R28, S24)', () =>
        expectWelcome({ name: 'Test User' }, '/dashboard'));
});
