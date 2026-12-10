import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import Welcome from './Welcome.vue';

const titles: string[] = [];

vi.mock('@inertiajs/vue3', () => ({
    Head: defineComponent({
        props: { title: { type: String, default: '' } },
        setup(props) {
            titles.push(props.title);
            return () => null;
        },
    }),
}));
vi.mock('@/routes', () => ({
    login: () => ({ url: '/login' }),
    dashboard: () => ({ url: '/dashboard' }),
}));

async function render(user: { name: string } | null) {
    titles.length = 0;
    const app = createSSRApp(Welcome);
    app.config.globalProperties.$page = { props: { auth: { user } } };
    installTranslations(app, 'ca');
    return renderToString(app);
}

describe('Welcome page', () => {
    it('renders WelcomePage titled Guixa with the sign-in link for a guest (R26, R28, S24)', async () => {
        const html = await render(null);

        expect(titles).toEqual(['Guixa']);
        expect(html).toContain('welcome-page');
        expect(html).toMatch(/id="welcome-action"[^>]*href="\/login"/);
    });

    it('renders WelcomePage with the dashboard link for a signed-in member (R26, R28, S24)', async () => {
        const html = await render({ name: 'Test User' });

        expect(html).toContain('welcome-page');
        expect(html).toMatch(/id="welcome-action"[^>]*href="\/dashboard"/);
    });
});
