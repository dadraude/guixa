import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';

// Files already migrated to the plan's layout rules (plan.md "Layout rules").
// Each slice appends its pages, shell layouts and presentation components.
export const checkedFiles = [
    'pages/Dashboard.vue',
    'pages/News.vue',
    'pages/Wallet/Statement.vue',
    'pages/Member/Baskets/Index.vue',
    'pages/Member/Baskets/Show.vue',
    'pages/Stock/Index.vue',
    'pages/Producer/Cutoff.vue',
    'pages/Producer/CycleSummary.vue',
    'pages/Producer/Stock/Movements.vue',
    'pages/Producer/Products/Index.vue',
    'pages/Producer/Products/Create.vue',
    'pages/Producer/Products/Edit.vue',
    'components/StockProductFields.vue',
    'components/WeeklyProductFields.vue',
    'pages/Finance/Baskets/Index.vue',
    'pages/Finance/Baskets/Create.vue',
    'pages/Finance/Baskets/Show.vue',
    'pages/Finance/Stock/Index.vue',
    'pages/Finance/Stock/Movements.vue',
    'pages/Receptions/Index.vue',
    'pages/Receptions/Show.vue',
    'pages/Orders/Index.vue',
    'pages/Orders/Edit.vue',
    'components/orders/CycleCard.vue',
    'components/orders/OrderProductRow.vue',
    'layouts/AppLayout.vue',
    'layouts/app/AppSidebarLayout.vue',
    'components/AppShell.vue',
    'components/AppContent.vue',
    'components/AppSidebar.vue',
    'components/AppSidebarHeader.vue',
    'components/SectionSearch.vue',
    'components/SectionSearchTrigger.vue',
    'layouts/app/AppSectionSearch.vue',
    'components/Breadcrumbs.vue',
    'components/NavMain.vue',
    'components/NavUser.vue',
    'components/NavFooter.vue',
    'components/UserInfo.vue',
    'components/AppLogo.vue',
    'components/UserMenuContent.vue',
    'components/baskets/WeeklyLines.vue',
    'components/pickup/StockLines.vue',
    'components/pickup/ReturnLines.vue',
    'pages/Manage/Accounts/Index.vue',
    'pages/Manage/Roles/Index.vue',
    'pages/Manage/Households/Index.vue',
    'pages/Manage/Households/Show.vue',
    'pages/Manage/Producers/Index.vue',
    'pages/Catalogue/Producers/Index.vue',
    'pages/Catalogue/Producers/Products.vue',
    'pages/Catalogue/Producers/WeeklyProduct/Create.vue',
    'pages/Catalogue/Producers/WeeklyProduct/Edit.vue',
    'components/ProductAdministrationActions.vue',
    'pages/Manage/Cycles/Index.vue',
    'pages/Manage/Cycles/CycleCreateDialog.vue',
    'components/manager/CycleProductPicker.vue',
    'pages/Manage/Cycles/Show.vue',
    'pages/Manage/Settings.vue',
    'pages/Manage/Stock/Index.vue',
    'pages/Manage/Stock/Create.vue',
    'pages/Manage/Stock/Edit.vue',
    'pages/Manage/Stock/Movements.vue',
    'pages/Manage/ReturnItems/Index.vue',
    'pages/Manage/ReturnItems/Create.vue',
    'pages/Manage/ReturnItems/Edit.vue',
    'pages/settings/Appearance.vue',
    'pages/settings/Profile.vue',
    'pages/settings/Security.vue',
    'pages/auth/AcceptInvitation.vue',
    'pages/auth/ConfirmPassword.vue',
    'pages/auth/ForgotPassword.vue',
    'pages/auth/Login.vue',
    'pages/auth/ResetPassword.vue',
    'pages/auth/TwoFactorChallenge.vue',
    'pages/auth/VerifyEmail.vue',
    'layouts/settings/Layout.vue',
    'layouts/AuthLayout.vue',
    'layouts/auth/AuthSimpleLayout.vue',
    'components/Heading.vue',
    'components/TextLink.vue',
    'components/DeleteUser.vue',
    'components/ManageTwoFactor.vue',
    'components/TwoFactorRecoveryCodes.vue',
    'components/ManagePasskeys.vue',
];

const sources = import.meta.glob<string>('/resources/js/**/*.vue', {
    query: '?raw',
    import: 'default',
    eager: true,
});

const excludedFromChecks = ['components/ui/', 'pages/Welcome.vue'];

// Existing spacing retained by exact file and class; new off-grid values still fail.
// T46 entries were kept after a rendered before/after review. The Receptions/Show entry is a separate
// 005 T17 exception decided by the user (see its Deviation history entries), not a T46 review.
const retainedT46Spacing: Record<string, readonly string[]> = {
    // 005 T18 exception, extending the T17 allowlist decision (Q&A 306b3948) by default; see Deviation
    // 4e435137: gap-3 on the cycle block
    // (Index.vue:64), the producer row (:82) and its name group (:85), all 0.75rem. The manifest asserts them.
    'pages/Receptions/Index.vue': ['gap-3'],
    // 005 T21 exception, by file and class: gap-3 on each stock row's action group (0.75rem). The manifest asserts it
    // (rest-c1-landing-stock, stock-list); T21 does not change it.
    'pages/Finance/Stock/Index.vue': ['gap-3'],
    'pages/auth/Login.vue': ['space-x-3'],
    'layouts/auth/AuthSimpleLayout.vue': ['md:p-10'],
    'components/DeleteUser.vue': ['space-y-0.5', 'space-y-3'],
    'components/TwoFactorRecoveryCodes.vue': ['gap-3', 'mt-3', 'space-y-3'],
};

const spacingUtility =
    /^-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap-x|gap-y|gap|space-x|space-y)-(.+)$/;
const sizeUtility = /^-?(?:w|h|size|min-w|min-h|max-w|max-h)-\[.+\]$/;
// Step 1 (4 px) is allowed everywhere: the check cannot tell a single control
// from a container, so review and the visual check cover that rule.
const gridValues = new Set([
    '0',
    'px',
    'auto',
    'reverse',
    '1',
    '2',
    '4',
    '6',
    '8',
    '12',
]);

function withoutVariants(token: string): string {
    let depth = 0;
    let cut = -1;
    for (let index = 0; index < token.length; index++) {
        const char = token[index];
        if (char === '[' || char === '(') depth++;
        if (char === ']' || char === ')') depth--;
        if (char === ':' && depth === 0) cut = index;
    }
    return token.slice(cut + 1);
}

export function offGridClasses(source: string): string[] {
    const found = new Set<string>();
    for (const raw of source.split(/[\s"'`]+/)) {
        const utility = withoutVariants(raw).replace(/^!/, '');
        if (sizeUtility.test(utility)) {
            found.add(raw);
            continue;
        }
        const value = spacingUtility.exec(utility)?.[1];
        if (value === undefined) continue;
        if (!gridValues.has(value)) found.add(raw);
    }
    return [...found];
}

describe('layout rules static check', () => {
    it('flags off-grid steps and arbitrary spacing values', () => {
        const classes =
            'p-5 gap-3 py-1.5 md:px-7 w-[300px] -mt-[3px] space-y-3';
        expect(offGridClasses(classes)).toEqual([
            'p-5',
            'gap-3',
            'py-1.5',
            'md:px-7',
            'w-[300px]',
            '-mt-[3px]',
            'space-y-3',
        ]);
    });

    it('accepts the grid steps, with variants and negative margins', () => {
        const classes =
            'p-4 md:p-6 gap-2 gap-x-2 gap-x-1 @2xl:px-6 py-8 mt-12 -ml-1 mx-auto group-data-[collapsible=icon]:p-0 min-h-11 size-4 grid-cols-[minmax(0,1fr)_8rem]';
        expect(offGridClasses(classes)).toEqual([]);
    });

    it('lists only existing files and none of the excluded ones', () => {
        for (const file of checkedFiles) {
            expect(sources[`/resources/js/${file}`], file).toBeTypeOf('string');
            for (const excluded of excludedFromChecks) {
                expect(file.startsWith(excluded), file).toBe(false);
            }
        }
    });

    it('leaves the signed-in page width to the shared layout', () => {
        const pages = Object.entries(sources).filter(
            ([path, source]) =>
                (path.includes('/pages/') &&
                    /<Head\b/.test(source) &&
                    !path.includes('/auth/') &&
                    !path.endsWith('/Welcome.vue') &&
                    !path.includes('/settings/')) ||
                path.endsWith('/layouts/settings/Layout.vue'),
        );
        expect(pages.length).toBeGreaterThan(40);
        for (const [path, source] of pages) {
            const container = source.match(
                /<div\b[^>]*\bpilot-layout-page\b[^>]*>/,
            )?.[0];
            expect(container, path).toBeDefined();
            expect(container, path).not.toMatch(/max-w-|max-width|mx-auto/);
        }
    });

    it.each(checkedFiles)('%s uses only the spacing grid', (file) => {
        expect(offGridClasses(sources[`/resources/js/${file}`])).toEqual(
            retainedT46Spacing[file] ?? [],
        );
    });
});

// 005 T48 may leave outside .landing only what replaces a shell rule the reordered markup removed.
// Read from disk: the test runner replaces imported stylesheets with an empty string.
const appCss = readFileSync('resources/css/app.css', 'utf8');

const shellReplacementSelectors = [
    '.material-app-column',
    ".material-app-column > [data-slot='sidebar-inset']",
];

function selectorsOfSubBlock(css: string, task: string): string[] {
    const start = css.indexOf(`/* 005 ${task}`);
    if (start < 0) return [];
    const next = css.indexOf('/* 005 T', start + 1);
    return css
        .slice(start, next < 0 ? undefined : next)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split(/[{}]/)
        .filter((_, index, parts) => index < parts.length - 1)
        .map((part) => part.split(';').at(-1)!.replace(/\s+/g, ' ').trim())
        .filter((part) => part !== '' && !part.startsWith('@'))
        .flatMap((part) => part.split(',').map((selector) => selector.trim()));
}

describe('shell rule scope', () => {
    it('keeps the 005 T48 rules under .landing, apart from the replaced shell rules', () => {
        const unscoped = selectorsOfSubBlock(appCss, 'T48').filter(
            (selector) => !selector.startsWith('.landing '),
        );
        expect(unscoped).toEqual(shellReplacementSelectors);
    });

    it('keeps every 005 T49 rule under .landing', () => {
        const selectors = selectorsOfSubBlock(appCss, 'T49');

        expect(selectors).not.toEqual([]);
        expect(
            selectors.filter(
                (selector) => !/^(\.dark )?\.landing[ .[]/.test(selector),
            ),
        ).toEqual([]);
    });
});
