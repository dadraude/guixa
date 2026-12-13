// @vitest-environment jsdom
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it, vi } from 'vite-plus/test';
import AppLayout from '@/layouts/AppLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';

const inertia = vi.hoisted(() => ({
    layout: undefined as undefined | ((name: string) => unknown),
}));
vi.mock('@inertiajs/vue3', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/vue3')>()),
    createInertiaApp: (options: { layout: (name: string) => unknown }) => {
        inertia.layout = options.layout;
    },
}));

/*
 * 005 R29 inventory (OQ8, D19): no page resolves anything but the landing identity. The identity is no longer
 * admitted page by page; the two shells every page renders in carry it unconditionally (proved once in
 * layouts/auth/AuthSimpleLayout.spec.ts and composables/usePilotTheme.spec.ts), so this inventory proves that every
 * page is routed into one of them. The two standalone documents, resources/views/app.blade.php and
 * errors/minimal.blade.php, carry the landing paper (tests/Feature/ErrorPagesTest.php asserts it for the error
 * page); resources/views/mail/** is excluded on purpose.
 */
const root = join(import.meta.dirname, '..', '..');

function read(path: string): string {
    return readFileSync(join(root, path), 'utf8');
}

function filesUnder(dir: string, keep: (name: string) => boolean): string[] {
    return readdirSync(join(root, dir), { withFileTypes: true }).flatMap(
        (entry) => {
            const path = join(dir, entry.name);
            if (entry.isDirectory()) return filesUnder(path, keep);
            return keep(entry.name) ? [path] : [];
        },
    );
}

const sourceFile = (name: string) =>
    /\.(vue|ts)$/.test(name) && !name.endsWith('.spec.ts');

// Inertia page components, not the dialogs and detail sections some pages render.
const subComponent = /(?:Dialog|SettlementDetails)\.vue$/;
// The public landing page renders without a layout and carries the landing identity itself.
const layoutless = new Set(['Welcome']);

describe('every page resolves the landing identity', () => {
    const pages = filesUnder('resources/js/pages', (name) =>
        name.endsWith('.vue'),
    )
        .filter((path) => !subComponent.test(path))
        .map((path) =>
            relative('resources/js/pages', path).replace(/\.vue$/, ''),
        );

    it('routes each page into the app or auth shell, except the layoutless landing page', async () => {
        // app.ts applies the stored theme on load, which reads the media query.
        vi.stubGlobal('matchMedia', () => ({
            matches: false,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
        }));
        await import('@/app');
        const shells = [AppLayout, AuthLayout];
        const outside = pages.filter((name) => {
            const layout = inertia.layout?.(name);
            if (layoutless.has(name)) return layout !== null;
            return (
                ![layout].flat()[0] ||
                !shells.includes([layout].flat()[0] as never)
            );
        });

        expect(pages.length).toBeGreaterThan(40);
        expect(outside).toEqual([]);
    });
});

describe('no older opt-in remains', () => {
    it('keeps no page admission list or helper in application source', () => {
        const gate = /pilotPages|landingPages|pilotVariantFor|isPilotThemePage/;
        const offenders = filesUnder('resources/js', (name) =>
            sourceFile(name),
        ).filter(
            (path) => !path.includes('/fixtures/') && gate.test(read(path)),
        );

        expect(offenders).toEqual([]);
    });

    it('keeps the four orphaned layouts and the header deleted', () => {
        const names = filesUnder('resources/js', sourceFile).map((path) =>
            path.split('/').at(-1),
        );

        expect(names).not.toEqual(
            expect.arrayContaining([
                expect.stringMatching(
                    /^(AppHeaderLayout|AuthCardLayout|AuthSplitLayout|AppHeader)\.vue$/,
                ),
            ]),
        );
    });
});

describe('global palette', () => {
    it('has the landing tokens on :root and the older green palette gone', () => {
        const palette = read('public/theme-colors.css');

        expect(palette).not.toMatch(/#f8f7f4|#246b57|#1b1e1c|#a7d7c1/i);
        expect(read('resources/css/app.css')).toMatch(
            /:root\s*{[^}]*--welcome-paper:\s*#faf1dc/,
        );
    });

    // 005 R9: ochre is the landing accent, never the warning colour, in either mode.
    it('paints warnings gold, not the ochre accent', () => {
        const palette = read('public/theme-colors.css');

        expect(palette.match(/--pilot-warning:[^;]+;/g)).toEqual([
            '--pilot-warning: #7d6500;',
            '--pilot-warning: #e3cc3d;',
        ]);
    });
});
