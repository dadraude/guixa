import { useTwoFactorAuth } from '@/composables/useTwoFactorAuth';

/*
 * `settings/Security` states of the C4 fixture. The two-factor setup, recovery codes and passkeys run their real
 * components: only the Inertia HTTP client and the passkey endpoints' `fetch` are answered here (D21: no WebAuthn data).
 */
const enabledStates = [
    'enabled',
    'codes',
    'codes-error',
    'codes-busy',
    'disable-busy',
];
const confirmationStates = ['verify', 'verify-invalid', 'verify-busy'];
const emptyStates = ['empty', 'passkey-form', 'passkey-error', 'passkey-busy'];

const passkeys = [
    {
        id: 1,
        name: 'MacBook de Maria',
        authenticator: 'iCloud Keychain',
        created_at_diff: 'fa dos dies',
        last_used_at_diff: 'fa una hora',
    },
    {
        id: 2,
        name: 'Clau_d’accés_del_telèfon_de_la_cooperativa_de_la_Vall_de_les_Hortes',
        authenticator: null,
        created_at_diff: 'fa tres mesos',
        last_used_at_diff: null,
    },
];

export const securityProps = (state: string) => ({
    passwordRules: 'minlength:12',
    canManageTwoFactor: true,
    canManagePasskeys: true,
    twoFactorEnabled: enabledStates.includes(state),
    requiresConfirmation: confirmationStates.includes(state),
    passkeys: emptyStates.includes(state) ? [] : passkeys,
});

export const securityErrors = {
    invalid: {
        current_password: 'El camp contrasenya actual és obligatori.',
        password: 'El camp contrasenya ha de tenir almenys 12 caràcters.',
        password_confirmation:
            'La confirmació de la contrasenya no coincideix.',
    },
    serverError: { current_password: 'La contrasenya és incorrecta.' },
};

// A scannable-looking square is enough: the code inside is never decoded.
const qrCodeSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#000" d="M0 0h4v4H0zM6 0h4v4H6zM0 6h4v4H0zM5 5h2v2H5zM8 8h2v2H8z"/></svg>';
// Fortify's default secret is 16 characters.
const setupKey = 'JBSWY3DPEHPK3PXP';
const recoveryCodes = Array.from(
    { length: 8 },
    (_, index) => `x7Kq${index}mWn2L-9RtY${index}bHs4V`,
);

const never = () => new Promise<never>(() => {});

// Which request each busy state leaves unanswered.
const pendingRequests: Record<string, string> = {
    busy: 'post /settings/password',
    'enable-busy': 'post /user/two-factor-authentication',
    'disable-busy': 'post /user/two-factor-authentication',
    'codes-busy': 'post /user/two-factor-recovery-codes',
    'verify-busy': 'post /user/confirmed-two-factor-authentication',
};

// Answers the two-factor and passkey requests; `null` leaves the request to the page fixture.
export const securityReply = (
    state: string,
    request: string,
    page: { props: Record<string, unknown> },
) => {
    const json = (body: unknown, status = 200) => ({
        status,
        data: JSON.stringify(body),
        headers: {},
    });
    const inertia = (props: Record<string, unknown> = {}) => ({
        ...json({ ...page, props: { ...page.props, ...props } }),
        headers: { 'x-inertia': 'true' },
    });
    if (pendingRequests[state] === request) return never();
    if (
        state === 'passkey-remove-busy' &&
        request.startsWith('delete /user/passkeys/')
    )
        return never();
    if (request === 'get /user/two-factor-qr-code')
        return state === 'setup-error'
            ? json({}, 500)
            : json({ svg: qrCodeSvg, url: 'otpauth://totp/visual' });
    if (request === 'get /user/two-factor-secret-key')
        return json({ secretKey: setupKey });
    if (request === 'get /user/two-factor-recovery-codes')
        return state === 'codes-error' ? json({}, 500) : json(recoveryCodes);
    if (request === 'post /user/confirmed-two-factor-authentication')
        return inertia({
            errors: {
                confirmTwoFactorAuthentication: {
                    code: 'El codi d’autenticació de dos factors proporcionat no era vàlid.',
                },
            },
        });
    if (request === 'post /user/two-factor-authentication') return inertia();
    return null;
};

// The passkey client talks to its endpoints with `fetch`, so registration states are answered there.
const stubPasskeyEndpoints = (state: string) => {
    const realFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
        const url = String(input instanceof Request ? input.url : input);
        if (!url.includes('passkey')) return realFetch(input, init);
        if (state === 'passkey-busy') return never();
        return Promise.resolve(
            new Response(
                JSON.stringify({
                    message: 'No s’ha pogut registrar aquesta clau d’accés.',
                }),
                {
                    status: 422,
                    headers: { 'content-type': 'application/json' },
                },
            ),
        );
    };
};

export const prepareSecurity = (state: string) => {
    stubPasskeyEndpoints(state);
    // `continue-setup` is the page after the setup dialog was dismissed: the secret is already loaded.
    if (state !== 'continue-setup') return;
    const twoFactor = useTwoFactorAuth();
    twoFactor.qrCodeSvg.value = qrCodeSvg;
    twoFactor.manualSetupKey.value = setupKey;
};

type WaitFor = <T>(find: () => T | null | undefined) => Promise<T>;

// Reaches each state with the page's own controls, found by their rendered Catalan text.
export const runSecurity = async (state: string, waitFor: WaitFor) => {
    const find = <T extends Element>(selector: string) =>
        waitFor(() => document.querySelector<T>(selector));
    const press = async (text: string, scope = '#main-content') => {
        const button = await waitFor(() =>
            [
                ...document.querySelectorAll<HTMLButtonElement>(
                    `${scope} button`,
                ),
            ].find((candidate) => candidate.textContent?.trim() === text),
        );
        button.click();
        return button;
    };
    const type = (input: HTMLInputElement, value: string) => {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const openSetup = async () => {
        await press('Activa l’autenticació de dos factors');
        await find('[role="dialog"] input[readonly]');
    };
    const openVerification = async () => {
        await openSetup();
        await press('Continua', '[role="dialog"]');
        return find<HTMLInputElement>('[role="dialog"] #otp');
    };
    const confirmCode = async () => {
        type(await openVerification(), '123456');
        await waitFor(() =>
            document.querySelector(
                '[role="dialog"] button[type="submit"]:not(:disabled)',
            ),
        );
        await press('Confirma', '[role="dialog"]');
    };
    const showCodes = async () => {
        await press('Mostra els codis de recuperació');
        await find('[data-slot="card"] .font-mono, [data-slot="alert"]');
    };
    const openPasskeyForm = async () => {
        await press('Afegeix una clau d’accés');
        await find('#passkey-name');
    };
    const register = async () => {
        await openPasskeyForm();
        type(await find<HTMLInputElement>('#passkey-name'), 'Portàtil');
        await press('Registra la clau d’accés');
    };
    const openRemoval = async () => {
        (await find<HTMLButtonElement>('button[aria-label="Elimina"]')).click();
        await find('[role="dialog"]');
    };

    const steps: Record<string, () => Promise<unknown>> = {
        setup: openSetup,
        'setup-error': async () => {
            await press('Activa l’autenticació de dos factors');
            await find('[role="dialog"] [data-slot="alert"]');
        },
        'enable-busy': async () => {
            const button = await press('Activa l’autenticació de dos factors');
            await waitFor(() => button.disabled);
        },
        verify: openVerification,
        'verify-invalid': async () => {
            await confirmCode();
            await find('[role="dialog"] p.text-destructive');
        },
        'verify-busy': async () => {
            await confirmCode();
            await find('[role="dialog"] button[type="submit"]:disabled');
        },
        codes: showCodes,
        'codes-error': showCodes,
        'codes-busy': async () => {
            await showCodes();
            const button = await press('Regenera els codis');
            await waitFor(() => button.disabled);
        },
        'disable-busy': async () => {
            const button = await press(
                'Desactiva l’autenticació de dos factors',
            );
            await waitFor(() => button.disabled);
        },
        'passkey-form': openPasskeyForm,
        'passkey-error': async () => {
            await register();
            await find('#main-content form p.text-destructive');
        },
        'passkey-busy': async () => {
            await register();
            await find('#main-content form button[type="submit"]:disabled');
        },
        'passkey-remove': openRemoval,
        'passkey-remove-busy': async () => {
            await openRemoval();
            const button = await press(
                'Elimina la clau d’accés',
                '[role="dialog"]',
            );
            await waitFor(() => button.disabled);
        },
    };
    await steps[state]?.();
};
