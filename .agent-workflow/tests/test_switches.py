"""Exercise the optional Playwright probes on a disposable, offline page."""

import os
from pathlib import Path
import sys
import unittest

try:
    from playwright.async_api import async_playwright
except ImportError:
    async_playwright = None

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from switches import check_overlap, check_retry

HTML = """
<input type=checkbox id=a><input type=checkbox id=b><div role=alert hidden>Retry</div>
<script>
const alertBox = document.querySelector('[role=alert]');
for (const el of document.querySelectorAll('input')) {
    el.checked = !localStorage.getItem(el.id);
    el.onchange = async () => {
        el.disabled = true;
        try {
            await fetch('/save/' + el.id, {method: 'POST'});
            if (!(location.search && el.id === 'a')) localStorage.setItem(el.id, 'off');
            alertBox.hidden = true;
        } catch {
            el.checked = true;
            alertBox.hidden = false;
        } finally { el.disabled = false; }
    };
}
</script>
"""


@unittest.skipUnless(async_playwright and os.getenv('CHROME_BIN'), 'Requires Playwright and CHROME_BIN')
class Switches(unittest.IsolatedAsyncioTestCase):
    async def test_switches(self):
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(executable_path=os.environ['CHROME_BIN'])
            for scenario in ('overlap', 'retry', 'lost'):
                page = await browser.new_page()
                page.set_default_timeout(3000)

                async def offline(route):
                    await route.fulfill(content_type='text/html', body=HTML if route.request.method == 'GET' else '')

                await page.route('**/*', offline)
                await page.goto('http://fixture.test/' + ('?lost' if scenario == 'lost' else ''))
                first, second = page.locator('#a'), page.locator('#b')

                async def settle():
                    await page.wait_for_function("() => !document.querySelector('input:disabled')")

                args = (page, '**/save/**', first, second, settle)
                if scenario == 'lost':
                    with self.assertRaisesRegex(AssertionError, 'persist'):
                        await check_overlap(*args)
                elif scenario == 'overlap':
                    await check_overlap(*args)
                else:
                    await check_retry(page, '**/save/**', first, page.get_by_role('alert'), settle)
                await page.close()
            await browser.close()
