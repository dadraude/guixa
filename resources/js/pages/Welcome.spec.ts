import { describe, expect, it, vi } from 'vite-plus/test';
import { createSSRApp, defineComponent } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import type { User } from '@/types/auth';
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

const member: User = {
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.test',
    email_verified_at: null,
    created_at: '2026-10-01T12:00:00Z',
    updated_at: '2026-10-01T12:00:00Z',
};

type SharedPage = { props: { auth: { user: User | null } } };

async function render(user: User | null) {
    titles.length = 0;
    const app = createSSRApp(Welcome);
    // The shared `Auth` type says `user: User`, but a guest has null at runtime.
    const page: SharedPage = { props: { auth: { user } } };
    app.config.globalProperties.$page =
        page as unknown as typeof app.config.globalProperties.$page;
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
        const html = await render(member);

        expect(html).toContain('welcome-page');
        expect(html).toMatch(/id="welcome-action"[^>]*href="\/dashboard"/);
    });
});
