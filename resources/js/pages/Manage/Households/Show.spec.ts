// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';
import SettlementDetails from './SettlementDetails.vue';
import HouseholdShow from './Show.vue';

const visit = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');

    return {
        Head: () => null,
        Form: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h(
                        'form',
                        attrs,
                        slots.default?.({ errors: {}, processing: false }),
                    ),
        }),
        Link: defineComponent({
            props: ['href'],
            setup:
                (props, { slots }) =>
                () =>
                    h(
                        'a',
                        { href: props.href?.url ?? props.href },
                        slots.default?.(),
                    ),
        }),
        router: { visit },
    };
});
vi.mock('laravel-vue-i18n', () => ({
    trans: (key: string, replacements: Record<string, string> = {}) =>
        Object.entries(replacements).reduce(
            (text, [name, value]) => text.replace(`:${name}`, value),
            key,
        ),
}));

const member = (accountId: string, over: Record<string, unknown> = {}) => ({
    accountId,
    name: `Membre ${accountId}`,
    email: `${accountId}@example.test`,
    invitationPending: false,
    invitationExpired: false,
    invitationExpiresAt: null,
    ...over,
});
const expired = member('pau', {
    invitationPending: true,
    invitationExpired: true,
});
const openBasket = {
    basketId: 'b1',
    date: '2026-11-12',
    status: 'validated',
};

const settle = async () => {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 10));
};
const find = (selector: string) =>
    document.body.querySelector<HTMLElement>(selector);

describe('household page', () => {
    let wrapper: ReturnType<typeof mountPage> | null = null;
    const mountPage = ({
        active = true,
        members = [member('anna'), expired],
        balanceCents = 4250,
        openBaskets = [openBasket],
    } = {}) =>
        mount(HouseholdShow, {
            props: {
                household: { id: 'h1', name: 'Can Puig', active, members },
                otherHouseholds: [
                    {
                        id: 'h2',
                        name: 'Família Soler',
                        active: true,
                        memberCount: 1,
                    },
                ],
                deactivationWarning: {
                    householdId: 'h1',
                    householdName: 'Can Puig',
                    balanceCents,
                    openBaskets,
                },
            } as never,
            attachTo: document.body,
        });

    const deactivateButton = () =>
        wrapper!.get<HTMLButtonElement>('[data-test="deactivate-household"]');
    const openDeactivation = async () => {
        deactivateButton().element.focus();
        await deactivateButton().trigger('click');
        await settle();
    };

    const menuTrigger = (row = 0) =>
        wrapper!.findAll<HTMLButtonElement>('[data-test="row-actions"]')[row]
            .element;
    const menuItems = () => [
        ...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ];
    const key = (target: Element, name: string) =>
        target.dispatchEvent(
            new KeyboardEvent('keydown', { key: name, bubbles: true }),
        );
    const openMenu = async (row = 0) => {
        menuTrigger(row).focus();
        key(menuTrigger(row), 'Enter');
        await settle();
    };
    const choose = async (item: string, row = 0) => {
        await openMenu(row);
        find(`[data-test="row-action-${item}"]`)!.click();
        await settle();
    };
    const rows = () => wrapper!.findAll('.detail-members > li');
    const membersHeading = () =>
        wrapper!.findAll('h2').find((h2) => h2.text().startsWith('Members'))!
            .element;

    afterEach(() => {
        wrapper?.unmount();
        wrapper = null;
        visit.mockReset();
        document.body.innerHTML = '';
        document.body.style.pointerEvents = '';
    });

    it('Cancel in the deactivation dialog sends nothing and focus returns to the button', async () => {
        wrapper = mountPage();
        await openDeactivation();
        find('[data-test="confirm-cancel"]')!.click();
        await settle();

        expect(visit).not.toHaveBeenCalled();
        expect(find('[data-test="confirm-dialog"]')).toBeNull();
        expect(document.activeElement).toBe(deactivateButton().element);
    });

    it('confirming sends one deactivate request with the generated verb and URL', async () => {
        wrapper = mountPage();
        const zone = wrapper.get('[data-test="danger-zone"]');
        expect(zone.text()).toContain('Deactivating unlinks every member.');
        expect(
            zone.findComponent(SettlementDetails).props('settlement'),
        ).toMatchObject({ householdId: 'h1', balanceCents: 4250 });
        expect(deactivateButton().attributes('data-variant')).toBe(
            'destructive',
        );

        await openDeactivation();
        const confirm = find('[data-test="confirm-action"]')!;
        confirm.click();
        confirm.click();

        expect(visit).toHaveBeenCalledTimes(1);
        const [url, options] = visit.mock.calls[0];
        expect(url).toBe('/manage/households/h1/deactivate');
        expect(options).toMatchObject({
            method: 'post',
            preserveScroll: true,
            // Without it Inertia remounts the page and the focus return never runs.
            preserveState: true,
        });

        options.onStart();
        await nextTick();
        expect(deactivateButton().element.disabled).toBe(true);
        expect((confirm as HTMLButtonElement).disabled).toBe(true);

        // The server answers with an inactive household: the zone goes and focus lands on the title.
        await wrapper.setProps({
            household: {
                id: 'h1',
                name: 'Can Puig',
                active: false,
                members: [],
            },
        } as never);
        options.onFinish();
        await settle();
        expect(wrapper.find('[data-test="danger-zone"]').exists()).toBe(false);
        expect(document.activeElement).toBe(wrapper.get('h1').element);
    });

    it('a refused deactivation closes the dialog and returns focus to the button', async () => {
        wrapper = mountPage();
        await openDeactivation();
        find('[data-test="confirm-action"]')!.click();
        const [, options] = visit.mock.calls[0];
        options.onStart();
        await nextTick();

        // The server answers with an error and the same active household.
        options.onFinish();
        await settle();

        expect(find('[data-test="confirm-dialog"]')).toBeNull();
        expect(document.activeElement).toBe(deactivateButton().element);
    });

    it('shows the header, the three figures and the Members card with its count', () => {
        wrapper = mountPage();
        const header = wrapper.get('header');

        expect(header.get('h1').text()).toBe('Can Puig');
        expect(header.get('.material-status').text()).toBe('Active');
        expect(header.text()).toContain('Active household');
        expect(wrapper.findAll('h1')).toHaveLength(1);
        const figure = (key: string) =>
            wrapper!.get(`[data-test="figure-${key}"]`).text();
        expect(figure('balance')).toContain('42,50');
        expect(figure('open-baskets')).toContain('1');
        expect(figure('invitations')).toContain('0 pending, 1 expired');
        expect(figure('invitations')).toContain('Invitation expired');
        expect(
            wrapper
                .findAll('h2')
                .map((heading) => heading.text().replace(/\s+/g, ' ')),
        ).toContain('Members (2)');
    });

    it('shows zero balance and baskets and omits the invitations figure at zero', () => {
        wrapper = mountPage({
            members: [member('anna')],
            balanceCents: 0,
            openBaskets: [],
        });

        expect(wrapper.get('[data-test="figure-balance"]').text()).toContain(
            '0,00',
        );
        expect(wrapper.get('[data-test="figure-open-baskets"] dd').text()).toBe(
            '0',
        );
        expect(wrapper.find('[data-test="figure-invitations"]').exists()).toBe(
            false,
        );
    });

    it('Invite member focuses the name field and scrolls it into view', async () => {
        const scroll = vi.fn();
        Element.prototype.scrollIntoView = scroll;
        wrapper = mountPage();

        await wrapper.get('[data-test="invite-member"]').trigger('click');

        expect(document.activeElement?.id).toBe('member-name');
        expect(scroll.mock.contexts).toEqual([find('#member-name')]);
        expect(wrapper.find('[data-test="more-actions"]').exists()).toBe(false);
    });

    it('inactive: Reactivate is the primary, the notice stays and there is no danger zone', () => {
        wrapper = mountPage({ active: false });
        const header = wrapper.get('header');

        expect(header.get('.material-status').text()).toBe('Inactive');
        expect(header.text()).toContain(
            'Inactive household: adding a member reactivates it',
        );
        const reactivate = header.get('form button[type="submit"]');
        expect(reactivate.text()).toBe('Reactivate household');
        expect(header.get('form').attributes('action')).toBe(
            '/manage/households/h1/reactivate',
        );
        expect(wrapper.find('[data-test="invite-member"]').exists()).toBe(
            false,
        );
        expect(wrapper.find('[data-test="reactivation-notice"]').text()).toBe(
            'Members can be linked to this household again after reactivation.',
        );
        expect(wrapper.find('[data-test="danger-zone"]').exists()).toBe(false);
        expect(wrapper.find('#member-name').exists()).toBe(true);
    });

    it('Shows the rename pencil in the header, keeps one H1 while editing and has no loose rename form', async () => {
        wrapper = mountPage();
        const title = () => wrapper!.get('.detail-header-title');

        expect(wrapper.find('#rename').exists()).toBe(false);
        await title().get('[data-test="rename-household"]').trigger('click');

        expect(wrapper.findAll('h1').map((h1) => h1.text())).toEqual([
            'Can Puig',
        ]);
        expect(title().find('input#rename').exists()).toBe(true);
    });

    it('links the Wallet tab and breadcrumb instead of the loose links', () => {
        wrapper = mountPage();
        const tabs = wrapper.get('nav[aria-label="Household sections"]');

        expect(
            tabs.findAll('a').map((link) => [link.text(), link.attributes()]),
        ).toMatchObject([
            ['Household', { 'aria-current': 'page' }],
            ['Wallet', { href: '/finance/households/h1/wallet' }],
        ]);
        expect(wrapper.get('header nav a').attributes('href')).toBe(
            '/manage/households',
        );
        expect(wrapper.text()).not.toContain('Back to households');
        expect(wrapper.text()).not.toContain(
            'Wallet: balance, top-ups and corrections',
        );
    });

    it('Escape on an open row menu closes it and focus returns to its button', async () => {
        wrapper = mountPage();
        await openMenu();
        expect(menuItems()).not.toHaveLength(0);

        const trigger = menuTrigger();
        key(menuItems()[0], 'Escape');

        // Reka restores focus asynchronously after the menu unmounts.
        await expect.poll(() => document.activeElement).toBe(trigger);
        expect(menuItems()).toHaveLength(0);
    });

    it('a member with an expired invitation shows Resend and the expiry in its row and offers Move, Change email and Unlink', async () => {
        wrapper = mountPage();
        const row = rows()[1];

        expect(row.text()).toContain('Invitation pending');
        expect(row.text()).toContain('Link expired on');
        expect(row.findAll('button').map((button) => button.text())).toEqual([
            '',
            'Resend invitation',
        ]);
        expect(menuTrigger(1).getAttribute('aria-label')).toBe(
            'More actions for Membre pau',
        );

        await openMenu(1);
        expect(menuItems().map((item) => item.textContent?.trim())).toEqual([
            'Move',
            'Change email',
            'Unlink',
        ]);
    });

    it('an active member shows no visible button and offers Move and Unlink only', async () => {
        wrapper = mountPage();

        expect(
            rows()[0]
                .findAll('button')
                .map((button) => button.attributes('data-test')),
        ).toEqual(['row-actions']);
        await openMenu();
        expect(menuItems().map((item) => item.textContent?.trim())).toEqual([
            'Move',
            'Unlink',
        ]);
    });

    it('offers no Move when there is no other household', async () => {
        wrapper = mountPage();
        await wrapper.setProps({ otherHouseholds: [] } as never);

        await openMenu();

        expect(menuItems().map((item) => item.textContent?.trim())).toEqual([
            'Unlink',
        ]);
    });

    it('the menu opens the Move and Change email dialogs and Escape sends nothing', async () => {
        wrapper = mountPage();

        for (const [item, field, action] of [
            [
                'move',
                '[data-slot="select-trigger"]',
                '/manage/accounts/pau/household',
            ],
            [
                'change-email',
                '#new-email-pau',
                '/manage/accounts/pau/invitation',
            ],
        ]) {
            await choose(item, 1);
            const dialog = find('[role="dialog"]')!;
            expect(dialog.querySelector(field)).not.toBeNull();
            expect(
                dialog.querySelector('form')!.getAttribute('action'),
            ).toContain(action);

            const submit = vi.fn();
            dialog.querySelector('form')!.addEventListener('submit', submit);
            key(document.activeElement!, 'Escape');
            await settle();

            expect(find('[role="dialog"]')).toBeNull();
            expect(submit).not.toHaveBeenCalled();
            expect(document.body.style.pointerEvents).not.toBe('none');
            expect(document.activeElement).toBe(menuTrigger(1));
        }
    });

    it('Cancel in the Unlink dialog sends nothing and focus returns to the menu button', async () => {
        wrapper = mountPage();
        await choose('unlink', 1);
        const dialog = find('[data-test="confirm-dialog"]')!;
        expect(dialog.textContent).toContain('Unlink Membre pau?');
        expect(dialog.textContent).toContain(
            'The account stays active without a household.',
        );
        expect(dialog.textContent).not.toContain('last member');

        find('[data-test="confirm-cancel"]')!.click();
        await settle();

        expect(visit).not.toHaveBeenCalled();
        expect(find('[data-test="confirm-dialog"]')).toBeNull();
        expect(document.activeElement).toBe(menuTrigger(1));
    });

    it('confirming Unlink sends one request and focus goes to the Members heading when the row leaves', async () => {
        wrapper = mountPage();
        await choose('unlink', 1);
        const confirm = find('[data-test="confirm-action"]')!;
        confirm.click();
        confirm.click();

        expect(visit).toHaveBeenCalledTimes(1);
        const [url, options] = visit.mock.calls[0];
        expect(url).toBe('/manage/accounts/pau/household?_method=DELETE');
        expect(options).toMatchObject({
            method: 'post',
            preserveScroll: true,
            preserveState: true,
        });

        options.onStart();
        await nextTick();
        expect(menuTrigger(1).disabled).toBe(true);
        await wrapper.setProps({
            household: {
                id: 'h1',
                name: 'Can Puig',
                active: true,
                members: [member('anna')],
            },
        } as never);
        // The member has left the props; the open dialog keeps the consequence it was confirmed with.
        expect(find('[data-test="confirm-dialog"]')!.textContent).not.toContain(
            'last member',
        );
        options.onFinish();
        await settle();

        expect(find('[data-test="confirm-dialog"]')).toBeNull();
        expect(document.activeElement).toBe(membersHeading());
    });

    it('the Unlink dialog of the last member says the household is deactivated too', async () => {
        wrapper = mountPage({ members: [member('anna')] });

        await choose('unlink');

        const consequence =
            'It is the last member, so the household is deactivated too.';
        expect(find('[data-test="confirm-dialog"]')!.textContent).toContain(
            consequence,
        );

        find('[data-test="confirm-action"]')!.click();
        visit.mock.calls[0][1].onStart();
        await wrapper.setProps({
            household: {
                id: 'h1',
                name: 'Can Puig',
                active: false,
                members: [],
            },
        } as never);

        expect(find('[data-test="confirm-dialog"]')!.textContent).toContain(
            consequence,
        );
    });

    it('after a move takes the row away focus goes to the Members heading', async () => {
        wrapper = mountPage();
        await choose('move', 1);

        await wrapper.setProps({
            household: {
                id: 'h1',
                name: 'Can Puig',
                active: true,
                members: [member('anna')],
            },
        } as never);
        find('[role="dialog"] form')!.dispatchEvent(new Event('success'));
        await settle();

        expect(find('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(membersHeading());
    });
});
