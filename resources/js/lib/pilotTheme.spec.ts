// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { usePage } from '@inertiajs/vue3';
import AppLayout from '@/layouts/AppLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { isPilotThemePage, pilotVariantFor } from './pilotTheme';

vi.mock('@inertiajs/vue3', async () => {
    const { reactive } = await import('vue');
    const page = reactive({ component: 'Orders/Index' });
    return { usePage: () => page };
});

vi.mock('@/layouts/app/AppSidebarLayout.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: {
                pilotTheme: Boolean,
                managerTheme: Boolean,
                pilotVariant: String,
            },
            setup(props) {
                return () =>
                    h('div', {
                        'data-variant': String(props.pilotVariant ?? ''),
                        'data-pilot': String(props.pilotTheme),
                        'data-manager': String(props.managerTheme),
                    });
            },
        }),
    };
});

vi.mock('@/layouts/auth/AuthSimpleLayout.vue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: {
                pilotTheme: Boolean,
                pilotVariant: String,
                title: String,
                description: String,
            },
            setup(props) {
                return () =>
                    h('div', {
                        'data-auth-pilot': String(props.pilotTheme),
                        'data-auth-variant': String(props.pilotVariant ?? ''),
                    });
            },
        }),
    };
});

describe('pilot theme page selection', () => {
    it('opts the actual AuthLayout in for authentication pages only', async () => {
        const page = usePage();
        page.component = 'auth/Login';
        const wrapper = mount(AuthLayout);
        const flag = () =>
            wrapper.get('[data-auth-pilot]').attributes('data-auth-pilot');
        expect(flag()).toBe('true');
        page.component = 'auth/TwoFactorChallenge';
        await nextTick();
        expect(flag()).toBe('true');
        page.component = 'Welcome';
        await nextTick();
        expect(flag()).toBe('false');
        wrapper.unmount();
        page.component = 'Orders/Index';
    });

    it('passes the variant through the actual AuthLayout only on admitted pages', async () => {
        const page = usePage();
        page.component = 'auth/Login';
        const wrapper = mount(AuthLayout);
        const variant = () =>
            wrapper.get('[data-auth-variant]').attributes('data-auth-variant');
        expect(variant()).toBe('landing');
        for (const component of [
            'auth/ForgotPassword',
            'auth/ResetPassword',
            'auth/VerifyEmail',
            'auth/ConfirmPassword',
            'auth/TwoFactorChallenge',
            'auth/AcceptInvitation',
        ]) {
            page.component = component;
            await nextTick();
            expect(variant(), component).toBe('landing');
        }
        page.component = 'Welcome';
        await nextTick();
        expect(variant()).toBe('');
        wrapper.unmount();
        page.component = 'Orders/Index';
    });

    it('updates the actual AppLayout opt-in as Inertia changes page', async () => {
        const page = usePage();
        const wrapper = mount(AppLayout);
        expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
            'true',
        );
        page.component = 'Dashboard';
        await nextTick();
        expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
            'true',
        );
        page.component = 'Orders/Edit';
        await nextTick();
        expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
            'true',
        );
        page.component = 'Stock/Index';
        await nextTick();
        expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
            'true',
        );
        page.component = 'Welcome';
        await nextTick();
        expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
            'false',
        );
        wrapper.unmount();
    });

    it('uses the Manager pilot shell on every independent basket page', async () => {
        const page = usePage();
        const wrapper = mount(AppLayout);
        for (const component of [
            'Finance/Baskets/Index',
            'Finance/Baskets/Create',
            'Finance/Baskets/Show',
        ]) {
            page.component = component;
            await nextTick();
            expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
                'true',
            );
            expect(
                wrapper.get('[data-manager]').attributes('data-manager'),
            ).toBe('true');
        }
        page.component = 'Wallet/Statement';
        await nextTick();
        expect(wrapper.get('[data-pilot]').attributes('data-pilot')).toBe(
            'true',
        );
        expect(wrapper.get('[data-manager]').attributes('data-manager')).toBe(
            'false',
        );
        wrapper.unmount();
    });

    it.each([
        ['Orders/Index', true],
        ['Orders/Edit', true],
        ['Dashboard', true],
        ['Wallet/Statement', true],
        ['Member/Baskets/Index', true],
        ['Member/Baskets/Show', true],
        ['Stock/Index', true],
        ['Producer/Cutoff', true],
        ['Producer/CycleSummary', true],
        ['Producer/Products/Index', true],
        ['Producer/Products/Create', true],
        ['Producer/Products/Edit', true],
        ['Manage/Accounts/Index', true],
        ['Manage/Roles/Index', true],
        ['Manage/Households/Index', true],
        ['Manage/Households/Show', true],
        ['Manage/Producers/Index', true],
        ['Catalogue/Producers/Index', true],
        ['Catalogue/Producers/Products', true],
        ['Catalogue/Producers/Availability', true],
        ['Catalogue/Producers/WeeklyProduct/Create', true],
        ['Catalogue/Producers/WeeklyProduct/Edit', true],
        ['Manage/Cycles/Index', true],
        ['Manage/Cycles/Show', true],
        ['Receptions/Index', true],
        ['Receptions/Show', true],
        ['Manage/Settings', true],
        ['Manage/Stock/Index', true],
        ['Manage/Stock/Create', true],
        ['Manage/Stock/Edit', true],
        ['Manage/Stock/Movements', true],
        ['Finance/Stock/Index', true],
        ['Finance/Stock/Movements', true],
        ['Producer/Stock/Movements', true],
        ['Manage/ReturnItems/Index', true],
        ['Manage/ReturnItems/Create', true],
        ['Manage/ReturnItems/Edit', true],
        ['Catalogue/Stock/Movements', true],
        ['Finance/Baskets/Index', true],
        ['Finance/Baskets/Create', true],
        ['Finance/Baskets/Show', true],
        ['settings/Appearance', true],
        ['settings/Profile', true],
        ['settings/Security', true],
        ['auth/AcceptInvitation', true],
        ['auth/ConfirmPassword', true],
        ['auth/ForgotPassword', true],
        ['auth/Login', true],
        ['auth/ResetPassword', true],
        ['auth/TwoFactorChallenge', true],
        ['auth/VerifyEmail', true],
        ['auth/Other', false],
        ['settings/Other', false],
        ['Welcome', false],
        ['Orders/Other', false],
    ])('%s is pilot: %s', (page, expected) => {
        expect(isPilotThemePage(page)).toBe(expected);
    });
});

describe('landing variant admission', () => {
    it.each([
        ['Manage/Stock/Index', 'landing'],
        ['Manage/Stock/Create', 'landing'],
        ['Manage/Stock/Create/Extra', null],
        ['Manage/Stock/Edit', 'landing'],
        ['Manage/Stock/Edit/Extra', null],
        ['Manage/Stock/Movements', 'landing'],
        ['Manage/Stock/Movements/Extra', null],
        ['Manage/Stock/Index/Extra', null],
        ['Manage/Stock/IndexOld', null],
        ['manage/stock/index', null],
        ['Manage/', null],
        ['Manage/Accounts/Index', 'landing'],
        ['Manage/Accounts/Index/Extra', null],
        ['Manage/Roles/Index', 'landing'],
        ['Manage/Roles/Index/Extra', null],
        ['Manage/Roles', null],
        ['Manage/Households/Index', 'landing'],
        ['Manage/Households/Index/Extra', null],
        ['Manage/Households/Show', 'landing'],
        ['Manage/Households/Show/Extra', null],
        ['Manage/Producers/Index', 'landing'],
        ['Manage/Producers/Index/Extra', null],
        ['Manage/Settings', 'landing'],
        ['Manage/Cycles/Index', 'landing'],
        ['Manage/Cycles/Show', 'landing'],
        ['Manage/Settings/Extra', null],
        ['Stock/Index', 'landing'],
        ['Stock/Index/Extra', null],
        ['Member/Baskets/Index', 'landing'],
        ['Member/Baskets/Show', 'landing'],
        ['Member/Baskets/Show/Extra', null],
        ['Finance/Stock/Index', 'landing'],
        ['Orders/Index', 'landing'],
        ['Orders/Edit', 'landing'],
        ['Orders/Other', null],
        ['Orders/Index/Extra', null],
        ['Orders/', null],
        ['Catalogue/Producers/Index', 'landing'],
        ['Catalogue/Producers/Index/Extra', null],
        ['Catalogue/Producers', null],
        ['Catalogue/Producers/Products', 'landing'],
        ['Catalogue/Producers/Products/Extra', null],
        ['Catalogue/Producers/Product', null],
        ['Catalogue/Producers/Availability', 'landing'],
        ['Catalogue/Producers/Availability/Extra', null],
        ['Catalogue/Producers/WeeklyProduct/Create', 'landing'],
        ['Catalogue/Producers/WeeklyProduct/Create/Extra', null],
        ['Catalogue/Producers/WeeklyProduct/Edit', 'landing'],
        ['Catalogue/Producers/WeeklyProduct/Edit/Extra', null],
        ['Manage/ReturnItems/Index', 'landing'],
        ['Manage/ReturnItems/Index/Extra', null],
        ['Manage/ReturnItems/Create', 'landing'],
        ['Manage/ReturnItems/Create/Extra', null],
        ['Manage/ReturnItems/Edit', 'landing'],
        ['Manage/ReturnItems/Edit/Extra', null],
        ['Catalogue/Stock/Movements', 'landing'],
        ['Catalogue/Stock/Movements/Extra', null],
        ['Catalogue/Stock', null],
        ['Producer/Cutoff', 'landing'],
        ['Producer/Cutoff/Extra', null],
        ['Producer/CycleSummary', 'landing'],
        ['Producer/CycleSummary/Extra', null],
        ['Producer/Products/Index', 'landing'],
        ['Producer/Products/Index/Extra', null],
        ['Producer/Products/Create', 'landing'],
        ['Producer/Products/Create/Extra', null],
        ['Producer/Products/Edit', 'landing'],
        ['Producer/Products/Edit/Extra', null],
        ['Producer/Products', null],
        ['Producer/Stock/Movements', 'landing'],
        ['Producer/Stock/Movements/Extra', null],
        ['Receptions/Show', 'landing'],
        ['Receptions/Show/Extra', null],
        ['Receptions/Index', 'landing'],
        ['Receptions/Index/Extra', null],
        ['Finance/Baskets/Index', 'landing'],
        ['Finance/Baskets/Show', 'landing'],
        ['Finance/Baskets/Index/Extra', null],
        ['Finance/Baskets/Show/Extra', null],
        ['Finance/Baskets/Create', 'landing'],
        ['Finance/Stock/Movements', 'landing'],
        ['Wallet/Statement', 'landing'],
        ['Wallet/Statement/Extra', null],
        ['auth/Login', 'landing'],
        ['auth/Login/Extra', null],
        ['auth/ForgotPassword', 'landing'],
        ['auth/ForgotPassword/Extra', null],
        ['auth/ResetPassword', 'landing'],
        ['auth/ResetPassword/Extra', null],
        ['auth/VerifyEmail', 'landing'],
        ['auth/VerifyEmail/Extra', null],
        ['auth/ConfirmPassword', 'landing'],
        ['auth/ConfirmPassword/Extra', null],
        ['auth/TwoFactorChallenge', 'landing'],
        ['auth/TwoFactorChallenge/Extra', null],
        ['auth/AcceptInvitation', 'landing'],
        ['auth/AcceptInvitation/Extra', null],
        ['settings/Profile', 'landing'],
        ['settings/Profile/Extra', null],
        ['settings/Appearance', 'landing'],
        ['settings/Appearance/Extra', null],
        ['settings/Security', 'landing'],
        ['settings/Security/Extra', null],
        ['Dashboard', 'landing'],
        ['Dashboard/Extra', null],
        ['Welcome', null],
    ])('%s -> %s', (page, expected) => {
        expect(pilotVariantFor(page)).toBe(expected);
    });

    it('passes the variant through the actual AppLayout only on the exact page and clears it on leaving', async () => {
        const page = usePage();
        const wrapper = mount(AppLayout);
        const variant = () =>
            wrapper.get('[data-pilot]').attributes('data-variant');
        for (const component of [
            'Orders/Other',
            'Catalogue/Producers/Index/Extra',
            'Catalogue/Producers',
            'Catalogue/Producers/Products/Extra',
            'Catalogue/Producers/Product',
            'Catalogue/Producers/Availability/Extra',
            'Catalogue/Producers/WeeklyProduct/Create/Extra',
            'Manage/Stock/Movements/Extra',
            'Producer/Stock/Movements/Extra',
            'Catalogue/Stock/Movements/Extra',
            'Receptions/Show/Extra',
            'Receptions/Index/Extra',
            'Finance/Baskets/Index/Extra',
            'Finance/Baskets/Show/Extra',
            'Producer/Cutoff/Extra',
            'Producer/CycleSummary/Extra',
            'Producer/Products/Index/Extra',
            'Producer/Products/Create/Extra',
            'Producer/Products/Edit/Extra',
            'Manage/Accounts/Index/Extra',
            'Manage/Roles/Index/Extra',
            'Manage/Households/Index/Extra',
            'Manage/Households/Show/Extra',
            'Manage/Producers/Index/Extra',
            'Manage/Settings/Extra',
            'Manage/Stock/Create/Extra',
            'Welcome',
        ]) {
            page.component = component;
            await nextTick();
            expect(variant()).toBe('');
        }
        page.component = 'Catalogue/Producers/Index';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Catalogue/Producers/Products';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Catalogue/Producers/Availability';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Catalogue/Producers/WeeklyProduct/Create';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Catalogue/Producers/WeeklyProduct/Edit';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Catalogue/Stock/Movements';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Producer/Products/Index';
        await nextTick();
        expect(variant()).toBe('landing');
        for (const component of [
            'Producer/Cutoff',
            'Producer/CycleSummary',
            'Producer/Stock/Movements',
            'Producer/Products/Create',
            'Producer/Products/Edit',
            'Receptions/Index',
            'Receptions/Show',
            'Finance/Baskets/Index',
            'Finance/Baskets/Create',
            'Finance/Baskets/Show',
            'Finance/Stock/Index',
            'Finance/Stock/Movements',
            'Manage/Accounts/Index',
            'Manage/Roles/Index',
            'Manage/Households/Index',
            'Manage/Households/Show',
            'Manage/Producers/Index',
            'Manage/Settings',
            'Wallet/Statement',
            'Stock/Index',
            'Member/Baskets/Index',
            'Member/Baskets/Show',
        ]) {
            page.component = component;
            await nextTick();
            expect(variant(), component).toBe('landing');
        }
        page.component = 'Manage/Stock/Index';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Manage/Stock/Create';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Manage/Stock/Edit';
        await nextTick();
        expect(variant()).toBe('landing');
        page.component = 'Orders/Other';
        await nextTick();
        expect(variant()).toBe('');
        page.component = 'Manage/Stock/Index';
        await nextTick();
        expect(variant()).toBe('landing');
        wrapper.unmount();
        page.component = 'Orders/Other';
    });

    it('carries the variant through AppLayout on both member order pages', async () => {
        const page = usePage();
        const wrapper = mount(AppLayout);
        for (const component of ['Orders/Index', 'Orders/Edit']) {
            page.component = component;
            await nextTick();
            expect(
                wrapper.get('[data-pilot]').attributes('data-variant'),
                component,
            ).toBe('landing');
        }
        page.component = 'Orders/Other';
        await nextTick();
        expect(wrapper.get('[data-pilot]').attributes('data-variant')).toBe('');
        wrapper.unmount();
    });
});
