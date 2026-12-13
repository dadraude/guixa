import { waitFor } from './chrome.mjs';

// Loads one manifest case and returns once its fonts and settled elements are ready.
export async function prepareCase(browser, manifest, item) {
    const { view, state, width, mode, text, id } = item;
    const url = new URL(view.path, manifest.baseUrl);
    for (const [key, value] of Object.entries({
        ...view.query,
        ...state.query,
    }))
        url.searchParams.set(key, value);
    url.searchParams.set('mode', mode.startsWith('system-') ? 'system' : mode);
    url.searchParams.set('text', text);
    const dark = mode.endsWith('dark');
    await browser.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: manifest.height ?? 900,
        deviceScaleFactor: 1,
        mobile: false,
    });
    await browser.send('Emulation.setEmulatedMedia', {
        features: [
            { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
            {
                name: 'prefers-reduced-motion',
                value: state.reducedMotion ? 'reduce' : 'no-preference',
            },
        ],
    });
    await browser.send('Page.navigate', { url: 'about:blank' });
    await waitFor(
        browser,
        'location.href === "about:blank" && document.readyState === "complete"',
        'blank document',
    );
    const navigation = await browser.send('Page.navigate', { url: url.href });
    if (navigation.errorText) throw new Error(navigation.errorText);
    await waitFor(
        browser,
        `location.href === ${JSON.stringify(url.href)} && document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(state.ready ?? view.root)})`,
        id,
    );
    const fonts = await browser.evaluate(`(async () => {
        await document.fonts.ready;
        return await Promise.all(${JSON.stringify(view.fonts)}.map(async css => {
            const faces = await document.fonts.load(css);
            return { css, available: document.fonts.check(css), loaded: faces.filter(face => face.status === 'loaded').length };
        }));
    })()`);
    if (
        fonts.some(
            (font) =>
                !font.available || (!view.systemFonts && font.loaded === 0),
        )
    )
        throw new Error('Required fonts not loaded: ' + JSON.stringify(fonts));
    await browser.evaluate(
        'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    );
    const settled = state.settled ?? [view.root];
    for (const selector of settled) {
        await waitFor(
            browser,
            `(() => {
            const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
            return nodes.length > 0 && nodes.every(node => node.getBoundingClientRect().width > 0 && getComputedStyle(node).opacity === '1' && getComputedStyle(node).visibility === 'visible' && (!node.hasAttribute('data-state') || node.dataset.state === 'open') && node.getAnimations({subtree:true}).every(a => a.playState === 'finished'));
        })()`,
            `settled capture: ${selector}`,
        );
    }
    return { url: url.href, fonts };
}
