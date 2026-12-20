"""Playwright async probes for initially checked switches on disposable test data."""

import asyncio


async def check_persistence(page, switches, settle, restore):
    await settle()
    await page.reload()
    if restore:
        await restore()
    for switch in switches:
        if await switch.is_checked():
            raise AssertionError("Off state did not persist across reload")


async def check_overlap(page, url, first, second, settle, restore=None):
    """Hold the first write until the second click. Use stable locators by item ID."""
    from playwright.async_api import expect

    for switch in (first, second):
        await expect(switch).to_be_checked()
    held, release = asyncio.Event(), asyncio.Event()

    async def hold(route):
        if route.request.method in ('POST', 'PATCH', 'PUT') and not held.is_set():
            held.set()
            await release.wait()
        await route.fallback()

    await page.route(url, hold)
    try:
        await first.click()
        await asyncio.wait_for(held.wait(), timeout=5)
        await second.click(timeout=5000)
    finally:
        release.set()
        await page.unroute(url, hold)
    await check_persistence(page, (first, second), settle, restore)


async def check_retry(page, url, switch, alert, settle, restore=None):
    """Abort one write, check rollback and retry without refreshing."""
    from playwright.async_api import expect

    await expect(switch).to_be_checked()
    await expect(alert).to_be_hidden()
    aborted = False

    async def interrupt(route):
        nonlocal aborted
        if not aborted and route.request.method in ('POST', 'PATCH', 'PUT'):
            aborted = True
            await route.abort('failed')
        else:
            await route.fallback()

    await page.route(url, interrupt)
    try:
        await switch.click()
        await expect(alert).to_be_visible()
        if not aborted:
            raise AssertionError("No matching write was intercepted")
        await expect(switch).to_be_checked()
        await expect(switch).to_be_enabled()
    finally:
        await page.unroute(url, interrupt)
    await switch.click()
    await expect(alert).to_be_hidden()
    await check_persistence(page, (switch,), settle, restore)
