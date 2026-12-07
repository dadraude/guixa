import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { createInertiaApp, http } from '@inertiajs/vue3';
import { defineComponent, h, type DefineComponent } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import AppSidebarLayout from '@/layouts/app/AppSidebarLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import AuthSimpleLayout from '@/layouts/auth/AuthSimpleLayout.vue';
import SettingsLayout from '@/layouts/settings/Layout.vue';
import { initializeTheme } from '@/composables/useAppearance';
import { initializeFlashToast } from '@/lib/flashToast';
import { installTranslations } from '@/lib/i18n';
import {
    prepareSecurity,
    runSecurity,
    securityErrors,
    securityProps,
    securityReply,
} from './rest-c4-landing-security-visual';

/*
 * Deterministic review fixture for checkpoint C4 (spec 005, slices 3-7): the auth shell, sign-in cards and settings.
 * Only the HTTP client is mocked: the real Inertia router, layouts, pages and portals run. It proves presentation, never
 * persistence or authorization. Each C4 task adds its pages and states here.
 */
const query = new URLSearchParams(window.location.search);
const fixtureUrl = window.location.href;
const pageName = query.get('page') ?? 'auth/Login';
const state = query.get('state') ?? 'default';
const components = import.meta.glob('../pages/**/*.vue', {
    eager: true,
}) as Record<string, { default: DefineComponent }>;
if (!components[`../pages/${pageName}.vue`]) {
    throw new Error(`Unknown visual page: ${pageName}`);
}

const mode = query.get('mode');
localStorage.setItem(
    'appearance',
    mode === 'light' || mode === 'dark' ? mode : 'system',
);
initializeTheme();
initializeFlashToast();
document.documentElement.style.fontSize =
    query.get('text') === '200' ? '32px' : '16px';

const account = {
    id: 'account-1',
    name: 'Maria Soler',
    email: 'maria@example.test',
    avatar: '',
    email_verified_at: ['unverified', 'status'].includes(state)
        ? null
        : '2026-10-01T12:00:00Z',
    created_at: '2026-10-01T12:00:00Z',
    updated_at: '2026-10-01T12:00:00Z',
};
const settingsPage = pageName.startsWith('settings/');
// `status` is the message a controller flashes back to the sign-in and recovery cards.
const status =
    state === 'status'
        ? 'T’hem enviat per correu l’enllaç per restablir la contrasenya.'
        : undefined;
const pageProps: Record<string, Record<string, unknown>> = {
    'auth/Login': { canResetPassword: true, status },
    'auth/ForgotPassword': { status },
    'auth/ResetPassword': {
        token: 'visual-token',
        email: account.email,
        passwordRules: 'minlength:12',
    },
    'auth/VerifyEmail': { verificationLinkSent: state === 'status' },
    'auth/ConfirmPassword': {},
    'auth/TwoFactorChallenge': {},
    'auth/AcceptInvitation': {
        token: 'visual-token',
        passwordRules: 'minlength:12',
    },
    'settings/Profile': {
        verificationLinkSent: state === 'status',
        mustVerifyEmail: true,
    },
    'settings/Appearance': {},
    'settings/Security': securityProps(state),
    Dashboard: {
        roles: ['member'],
        isManager: false,
        isMember: true,
        attention: [],
        opportunities: [],
        lastUpdatedAt: '2026-12-01T10:00:00Z',
        can: { showCaughtUp: true, showNoContext: false },
        areaShortcuts: [],
    },
    Welcome: {},
};
const urls: Record<string, string> = {
    'auth/Login': '/login',
    'auth/ForgotPassword': '/forgot-password',
    'auth/ResetPassword': '/reset-password/visual-token',
    'auth/VerifyEmail': '/email/verify',
    'auth/ConfirmPassword': '/user/confirm-password',
    'auth/TwoFactorChallenge': '/two-factor-challenge',
    'auth/AcceptInvitation': '/invitations/visual-token',
    'settings/Profile': '/settings/profile',
    'settings/Appearance': '/settings/appearance',
    'settings/Security': '/settings/security',
    Dashboard: '/dashboard',
    Welcome: '/',
};
const buildPage = (name: string) => {
    const guest = name.startsWith('auth/') || name === 'Welcome';
    return {
        component: name,
        url: urls[name] ?? '/',
        version: 'rest-c4-landing',
        props: {
            name: 'Guixa',
            locale: 'ca',
            errors: {},
            auth: {
                user: guest ? null : account,
                roles: guest ? [] : ['member'],
            },
            roleAreas: guest
                ? []
                : [{ role: 'member', label: 'Llar', href: '/orders' }],
            sidebarOpen: true,
            ...pageProps[name],
        },
    };
};
const page = buildPage(pageName);

// What the server answers to a refused submit: field validation (`invalid`) or its own refusal (`server-error`).
const invalidErrors: Record<string, Record<string, string>> = {
    'auth/Login': {
        email: 'El camp adreça electrònica ha de ser una adreça vàlida.',
        password: 'El camp contrasenya és obligatori.',
    },
    'auth/ForgotPassword': {
        email: 'El camp adreça electrònica ha de ser una adreça vàlida.',
    },
    'auth/ResetPassword': {
        password: 'El camp contrasenya ha de tenir almenys 12 caràcters.',
        password_confirmation:
            'La confirmació de la contrasenya no coincideix.',
    },
    'auth/ConfirmPassword': {
        password: 'El camp contrasenya és obligatori.',
    },
    'auth/TwoFactorChallenge': {
        code: 'El codi d’autenticació de dos factors proporcionat no era vàlid.',
        recovery_code: 'El codi de recuperació proporcionat no era vàlid.',
    },
    'auth/AcceptInvitation': {
        password: 'El camp contrasenya ha de tenir almenys 12 caràcters.',
        password_confirmation:
            'La confirmació de la contrasenya no coincideix.',
    },
    'settings/Profile': {
        name: 'El camp nom és obligatori.',
        email: 'El camp adreça electrònica ha de ser una adreça vàlida.',
    },
    'settings/Security': securityErrors.invalid,
};
const serverErrors: Record<string, Record<string, string>> = {
    'auth/Login': {
        email: 'Aquestes credencials no coincideixen amb els nostres registres.',
    },
    'auth/ForgotPassword': {
        email: 'Si us plau, espera uns segons abans de tornar-ho a provar.',
    },
    'auth/ResetPassword': {
        email: 'Aquest testimoni de restabliment de contrasenya no és vàlid.',
    },
    'auth/ConfirmPassword': {
        password: 'La contrasenya indicada és incorrecta.',
    },
    'auth/TwoFactorChallenge': {
        code: 'Massa intents. Torna-ho a provar d’aquí a uns segons.',
    },
    'settings/Profile': {
        email: 'Aquesta adreça electrònica ja està en ús.',
    },
    'settings/Security': securityErrors.serverError,
    // The expired or replaced link: the domain refusal AcceptInvitation returns.
    'auth/AcceptInvitation': {
        domain: 'Aquest enllaç d’invitació ha caducat o ja no és vàlid. Demana’n un de nou a un gestor.',
    },
};

// Request spy: the requests the real router sends, so busy, error and navigation states are proven to come from them.
const requests: string[] = [];
http.setClient({
    request: async (config: { url: string; method?: string }) => {
        const url = new URL(config.url, window.location.origin);
        const method = (config.method ?? 'get').toLowerCase();
        requests.push(`${method} ${url.pathname}`);
        document.body.dataset.evRequests = requests.join(',');
        const reply = (body: Record<string, unknown>) => ({
            status: 200,
            data: JSON.stringify(body),
            headers: { 'x-inertia': 'true' },
        });
        if (pageName === 'settings/Security') {
            const answer = securityReply(
                state,
                `${method} ${url.pathname}`,
                page,
            );
            if (answer) return answer;
        }
        // Busy: the request never answers, so the page stays in `processing`.
        if (state === 'busy' || state === 'delete-busy')
            return new Promise(() => {});
        if (state === 'delete-invalid')
            return reply({
                ...page,
                props: {
                    ...page.props,
                    errors: { password: 'La contrasenya és incorrecta.' },
                },
            });
        // Signing in lands on the dashboard, as the server redirects.
        if (state === 'navigate') return reply(buildPage('Dashboard'));
        // Saving answers with the toast the profile controller flashes.
        if (state === 'saved')
            return reply({
                ...page,
                flash: {
                    toast: { type: 'success', message: 'Perfil actualitzat.' },
                },
            });
        const errors = (state === 'invalid' ? invalidErrors : serverErrors)[
            pageName
        ];
        return reply({ ...page, props: { ...page.props, errors } });
    },
});

const initialPage = document.createElement('script');
initialPage.type = 'application/json';
initialPage.dataset.page = 'app';
initialPage.textContent = JSON.stringify(page);
if (pageName === 'settings/Security') prepareSecurity(state);
document.body.append(initialPage);

const sleep = (ms: number) =>
    new Promise((resolve) => window.setTimeout(resolve, ms));
const set = (key: string, value: string) =>
    document.body.setAttribute(`data-ev-${key}`, value);
// Colour transitions must finish before a value is recorded.
const settle = async () => {
    await sleep(50);
    for (let attempt = 0; attempt < 40; attempt++) {
        const running = document.getAnimations().filter(
            (animation) =>
                animation.playState === 'running' &&
                // The busy spinner never finishes.
                Number.isFinite(animation.effect?.getComputedTiming().endTime),
        );
        if (running.length === 0) return;
        await Promise.allSettled(
            running.map((animation) => animation.finished),
        );
        await sleep(25);
    }
};

// The identity a page shows: what its tokens resolve to inside the shell, and what its card and primary action paint.
const primaryAction =
    '[data-test="login-button"],[data-test="email-password-reset-link-button"],[data-test="reset-password-button"],[data-test="update-profile-button"],[data-test="update-password-button"],[data-test="confirm-password-button"],[data-test="accept-invitation-button"],.material-auth form button[type="submit"],.material-auth form button.bg-secondary';
const paint = (
    selector: string,
    property: 'backgroundColor' | 'fontFamily',
) => {
    const element = document.querySelector<HTMLElement>(selector);
    return element ? getComputedStyle(element)[property] : 'none';
};
const recordIdentity = (prefix = '') => {
    const shell =
        document.querySelector<HTMLElement>('.material-auth, #main-content') ??
        document.querySelector<HTMLElement>('#app > *')!;
    const probe = document.createElement('span');
    probe.style.color = 'var(--primary)';
    probe.style.backgroundColor = 'var(--background)';
    shell.append(probe);
    const resolved = getComputedStyle(probe);
    set(`${prefix}primary`, resolved.color);
    set(`${prefix}background`, resolved.backgroundColor);
    probe.remove();
    set(`${prefix}card`, paint('.pilot-panel', 'backgroundColor'));
    set(`${prefix}action`, paint(primaryAction, 'backgroundColor'));
    set(`${prefix}font`, getComputedStyle(shell).fontFamily);
    set(`${prefix}landing`, String(!!document.querySelector('.landing')));
};

// Text on a translucent tint, which the runner cannot composite, so the browser's own canvas does.
const tintedContrast = (
    box: HTMLElement,
    text: HTMLElement,
    behind = box.closest('.pilot-panel')!,
) => {
    const canvas = document.createElement('canvas').getContext('2d')!;
    const paintOver = (colour: string) => {
        canvas.fillStyle = colour;
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const luminance = (rgb: number[]) => {
        const [r, g, b] = rgb.map((channel) => {
            const value = channel / 255;
            return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    paintOver(getComputedStyle(behind).backgroundColor);
    const tint = luminance(paintOver(getComputedStyle(box).backgroundColor));
    const ink = luminance(paintOver(getComputedStyle(text).color));
    return (Math.max(tint, ink) + 0.05) / (Math.min(tint, ink) + 0.05);
};
const recordWarningContrast = () => {
    const text = document.querySelector<HTMLElement>('.text-destructive p');
    if (!text) return;
    const box = text.closest<HTMLElement>('.rounded-lg')!;
    set('warning-contrast', tintedContrast(box, text).toFixed(2));
};
// The weakest text of the passkey form: label, hint, error and the unfilled Cancel button.
const recordPasskeyFormContrast = () => {
    const form =
        document.querySelector<HTMLInputElement>('#passkey-name')?.form;
    if (!form) return;
    const texts = [
        ...form.querySelectorAll<HTMLElement>(
            'label, p, button[type="button"]',
        ),
    ].filter((element) => element.textContent?.trim());
    const weakest = Math.min(
        ...texts.map((text) => tintedContrast(form, text)),
    );
    set('form-contrast', weakest >= 4.5 ? 'passes' : weakest.toFixed(2));
};

// The two-factor alert writes in a translucent ink.
const recordAlertContrast = () => {
    const alert = document.querySelector<HTMLElement>('[data-slot="alert"]');
    if (!alert) return;
    const behind = alert.closest('[role="dialog"], .pilot-panel')!;
    const weakest = Math.min(
        ...[...alert.querySelectorAll<HTMLElement>('div, li')].map((text) =>
            tintedContrast(alert, text, behind),
        ),
    );
    set('alert-contrast', weakest >= 4.5 ? 'passes' : weakest.toFixed(2));
};

// The runner's layout check reads the close button's screen-reader text as overflow, so the dialog records its own fit.
const recordDialogFit = () => {
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) return;
    const box = dialog.getBoundingClientRect();
    set(
        'dialog-fits',
        String(
            dialog.scrollWidth <= dialog.clientWidth + 1 &&
                box.left >= 0 &&
                box.right <= window.innerWidth,
        ),
    );
};

const waitFor = async <T>(find: () => T | null | undefined): Promise<T> => {
    for (let attempt = 0; attempt < 120; attempt++) {
        const found = find();
        if (found) return found;
        await sleep(25);
    }
    throw new Error(`Visual target missing in state ${state}`);
};
// The two-factor card has a second form behind its "recovery code" toggle.
const showRecoveryMode = async () => {
    (await waitFor(() =>
        document.querySelector<HTMLButtonElement>(
            '.material-auth form button[type="button"]',
        ),
    ))!.click();
    await waitFor(() => document.querySelector('input[name="recovery_code"]'));
};
// Fills the card as a user would and presses its primary action.
const submit = async () => {
    for (const input of document.querySelectorAll<HTMLInputElement>(
        '.material-auth input:is([type="email"],[type="password"],[name="recovery_code"],[data-slot="input-otp"]):not([readonly])',
    )) {
        if (input.type === 'email') input.value = account.email;
        else if (input.dataset.slot === 'input-otp') input.value = '123456';
        else input.value = 'contrasenya-llarga';
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    (await waitFor(() =>
        document.querySelector<HTMLButtonElement>(primaryAction),
    ))!.click();
};
const runSubmit = async () => {
    await submit();
    await waitFor(() =>
        document.querySelector(
            state === 'busy'
                ? `:is(${primaryAction}):disabled`
                : '.material-auth p.text-destructive',
        ),
    );
};
// S24 start: sign-in (landing) -> the dashboard, which keeps its own look until its checkpoint.
const runNavigation = async () => {
    recordIdentity('before-');
    await submit();
    await waitFor(() => document.querySelector('#main-content h1'));
};

// The delete-account dialog, opened and submitted with its own controls.
const runDeleteDialog = async () => {
    (await waitFor(() =>
        document.querySelector<HTMLButtonElement>(
            '[data-test="delete-user-button"]',
        ),
    ))!.click();
    const confirm = await waitFor(() =>
        document.querySelector<HTMLButtonElement>(
            '[data-test="confirm-delete-user-button"]',
        ),
    );
    if (state === 'delete-dialog') return;
    const password = document.querySelector<HTMLInputElement>('#password')!;
    password.value = 'contrasenya-llarga';
    password.dispatchEvent(new Event('input', { bubbles: true }));
    confirm!.click();
    await waitFor(() =>
        document.querySelector(
            state === 'delete-busy'
                ? '[data-test="confirm-delete-user-button"]:disabled'
                : '[role="dialog"] p.text-destructive',
        ),
    );
};
const saveButton =
    '[data-test="update-profile-button"],[data-test="update-password-button"]';
const savedSignal: Record<string, string> = {
    busy: `:is(${saveButton}):disabled`,
    saved: '[data-sonner-toast]',
};
// Fills nothing: the profile card is prefilled and the password card is refused as sent.
const runSave = async () => {
    document.querySelector<HTMLButtonElement>(saveButton)!.click();
    await waitFor(() =>
        document.querySelector(
            savedSignal[state] ?? '.material-settings-form p.text-destructive',
        ),
    );
};
// The stored preference, read after each key so the keyboard walk of the theme menu can assert it.
const recordStoredAppearance = () => {
    const record = () =>
        set('stored', localStorage.getItem('appearance') ?? 'none');
    record();
    window.addEventListener('keyup', () => window.setTimeout(record), true);
};

// `variant-off`: the auth shell as it renders without an admission row, with the pilot theme and no variant.
const RevertedAuthLayout = defineComponent({
    inheritAttrs: false,
    setup:
        (_, { attrs, slots }) =>
        () =>
            h(AuthSimpleLayout, { ...attrs, pilotTheme: true }, slots),
});
// The same for the app shell of the settings pages.
const RevertedAppLayout = defineComponent({
    inheritAttrs: false,
    setup:
        (_, { attrs, slots }) =>
        () =>
            h(AppSidebarLayout, { ...attrs, pilotTheme: true }, slots),
});

void createInertiaApp({
    resolve: (name) => components[`../pages/${name}.vue`].default,
    layout: (name) => {
        if (name === 'Welcome') return null;
        if (name.startsWith('auth/'))
            return state === 'variant-off' ? RevertedAuthLayout : AuthLayout;
        if (name.startsWith('settings/'))
            return [
                state === 'variant-off' ? RevertedAppLayout : AppLayout,
                SettingsLayout,
            ];
        return AppLayout;
    },
    withApp: (app, { page: initial }) => {
        installTranslations(app, initial.props.locale);
        app.directive('focus', {
            mounted: (element: HTMLElement, shouldFocus) => {
                if (shouldFocus.value !== false) element.focus();
            },
        });
    },
    progress: false,
}).then(async () => {
    await settle();
    try {
        if (query.get('form') === 'recovery') await showRecoveryMode();
        if (['invalid', 'server-error', 'busy', 'saved'].includes(state))
            await (settingsPage ? runSave() : runSubmit());
        if (state.startsWith('delete-')) await runDeleteDialog();
        if (pageName === 'settings/Security') await runSecurity(state, waitFor);
        recordStoredAppearance();
        if (state === 'navigate') await runNavigation();
    } catch (error) {
        set('error', String(error));
    }
    await settle();
    recordIdentity();
    recordWarningContrast();
    recordPasskeyFormContrast();
    recordAlertContrast();
    recordDialogFit();
    document.body.dataset.visualReady = state;
    const restore = () =>
        window.history.replaceState(window.history.state, '', fixtureUrl);
    restore();
    window.setTimeout(restore, 100);
});
