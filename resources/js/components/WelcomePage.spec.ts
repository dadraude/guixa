// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { installTranslations } from '@/lib/i18n';
import WelcomePage from './WelcomePage.vue';

async function render(actionHref: string) {
    const app = createSSRApp(WelcomePage, {
        actionHref,
    });
    installTranslations(app, 'ca');
    return renderToString(app);
}

describe('public cooperative landing', () => {
    it('keeps the Catalan story, buying criteria, order steps and contact details', async () => {
        const html = await render('/login');

        expect(html).toContain('Alimentem el canvi.');
        expect(html).toContain('Cada setmana fem comanda');
        expect(html).toContain('Consumim amb sentit.');
        expect(html).toContain('Els criteris de La Guixa');
        expect(html).toContain('Aliments ecològics i de temporada');
        expect(html).toContain('Proximitat i compra directa');
        expect(html).toContain('Varietats locals i tradicions alimentàries');
        expect(html).toContain('Menys consum d’energia i relacions més justes');
        expect(html).toContain('guixa-logo.webp');
        expect(html).toContain('De la comanda a la cistella.');
        expect(html).toContain('Ens vols conèixer?');
        expect(html).toContain('Escriu-nos');
        expect(html).toContain('Instagram · @la_guixa');
        expect(html).toContain('href="https://www.instagram.com/la_guixa/"');
        expect(html).toContain('Ateneu La Sèquia de Manresa');
        expect(html).toContain('Prenem les decisions en assemblea');
        expect(html).toContain('acollim les noves sòcies');
        expect(html).toContain('pa i llegums');
        expect(html).toContain('No hi ha comanda mínima.');
        expect(html).not.toContain('laguixamanresa.wordpress.com');
        expect(html).toContain('href="#cooperative"');
        expect(html).not.toContain('href="#how-it-works"');
        expect(html).not.toContain('Com funciona');
        expect(html).toContain('href="#contact"');
        expect(html).toContain('href="mailto:laguixamanresa@gmail.com"');
    });

    it('links each navigation item to its section and the main invitation to contact', async () => {
        const page = document.createElement('div');
        page.innerHTML = await render('/login');

        const links = [...page.querySelectorAll('header nav a')];
        expect(links.map((link) => link.textContent?.trim())).toEqual([
            'La cooperativa',
            'Els criteris',
            'Contacte',
        ]);
        expect(links.map((link) => link.getAttribute('href'))).toEqual([
            '#cooperative',
            '#criteria',
            '#contact',
        ]);
        for (const link of links) {
            const target = link.getAttribute('href')!;
            expect(page.querySelectorAll(`section${target}`)).toHaveLength(1);
        }
        expect(page.querySelector('main a')?.getAttribute('href')).toBe(
            '#contact',
        );
        expect(page.querySelector('footer a')?.getAttribute('href')).toBe(
            '#top',
        );
    });

    it('lets phone users follow a section link or dismiss navigation with Escape', async () => {
        const page = mount(WelcomePage, {
            attachTo: document.body,
            props: { actionHref: '/login' },
            global: { plugins: [installTranslations] },
        });

        try {
            const toggle = page.get('header button');
            expect(toggle.attributes('aria-expanded')).toBe('false');
            const menu = '#' + toggle.attributes('aria-controls');
            await toggle.trigger('click');
            expect(toggle.attributes('aria-expanded')).toBe('true');
            expect(
                page
                    .get(menu)
                    .findAll('a')
                    .map((link) => link.attributes('href')),
            ).toEqual(['#cooperative', '#criteria', '#contact']);

            const link = page.get(`${menu} a`);
            (link.element as HTMLElement).focus();
            await link.trigger('keydown', { key: 'Escape' });
            expect(toggle.attributes('aria-expanded')).toBe('false');
            expect(document.activeElement).toBe(toggle.element);

            await toggle.trigger('click');
            await page.get(`${menu} a[href="#criteria"]`).trigger('click');
            expect(toggle.attributes('aria-expanded')).toBe('false');
        } finally {
            page.unmount();
        }
    });

    it('reserves space for the decorative line-drawn basket before it loads', async () => {
        const page = document.createElement('div');
        page.innerHTML = await render('/login');
        const basket = page.querySelector<HTMLImageElement>('main img')!;
        expect(basket.getAttribute('alt')).toBe('');
        expect(basket.width).toBeGreaterThan(0);
        expect(basket.height).toBeGreaterThan(0);
        expect(basket.getAttribute('src')).toContain('cooperative-basket');
        expect(basket.getAttribute('fetchpriority')).toBe('high');
    });

    it.each(['/login', '/dashboard'])(
        'keeps member access at %s',
        async (href) => {
            const html = await render(href);

            expect(html).toContain('Accés de sòcies');
            expect(html).toContain(`href="${href}"`);
        },
    );
});
