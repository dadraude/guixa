import { describe, expect, it } from 'vite-plus/test';
import {
    navigationGroupsFor,
    navigationItemsFor,
} from '@/composables/useAppNavigation';
import { sectionMap } from '@/lib/sectionMap';
import { toUrl } from '@/lib/utils';

// One line per section: its name, where it leads and the other paths that mark it.
function menuFor(...roles: string[]) {
    return navigationGroupsFor(roles.map((role) => ({ role }))).map((group) => [
        group.collapsible ? `${group.title} (collapsible)` : group.title,
        group.items.map((item) =>
            [
                item.title,
                toUrl(item.href),
                ...(item.alsoActiveOn ?? []).map((path) => `+${path}`),
            ].join(' '),
        ),
    ]);
}

const home = [undefined, ['Dashboard /dashboard']];
const receptions = 'Receptions /receptions';
const returnItems = 'Return items /catalogue/return-items';
const memberGroup = [
    'My household',
    [
        'Orders / +/cycles',
        'My baskets /baskets',
        'Stock catalogue /stock',
        'Wallet /wallet',
    ],
];
const producerGroup = [
    'Production',
    [
        'Products /producer/products +/producer/stock',
        'Default cutoff /producer/cutoff',
    ],
];

const managerCooperative = [
    'Cooperative',
    [
        'Cycles /manage/cycles',
        receptions,
        'Baskets /finance/baskets',
        'Households /manage/households +/finance/households',
    ],
];
const managerCatalogue = [
    'Catalog and stock',
    [
        'Producers /manage/producers +/catalogue',
        'Stock /manage/stock +/finance/stock',
        returnItems,
    ],
];
const administration = [
    'Administration (collapsible)',
    [
        'Accounts /manage/accounts',
        'Roles /manage/roles',
        'Settings /manage/settings',
    ],
];

describe('section map', () => {
    it.each([
        {
            name: 'Recepcions is under Cooperativa for a Receiver',
            roles: ['receiver'],
            expected: [home, ['Cooperative', [receptions]]],
        },
        {
            name: "puts Recepcions and Cistelles under Cooperativa and Finance's own Estoc",
            roles: ['finance'],
            expected: [
                home,
                ['Cooperative', [receptions, 'Baskets /finance/baskets']],
                ['Catalog and stock', ['Stock /finance/stock +/finance/stock']],
            ],
        },
        {
            name: 'gives a Catalogue account its own Productors page',
            roles: ['catalogue'],
            expected: [
                home,
                [
                    'Catalog and stock',
                    [
                        'Producers /catalogue/producers +/catalogue/stock',
                        returnItems,
                    ],
                ],
            ],
        },
        {
            name: 'gives a member and a producer only their own groups',
            roles: ['producer', 'member'],
            expected: [home, memberGroup, producerGroup],
        },
        {
            name: 'gives a manager without other roles every cooperative section',
            roles: ['manager'],
            expected: [
                home,
                managerCooperative,
                managerCatalogue,
                administration,
            ],
        },
        {
            name: "shows an account with every role the 17 sections once each, with the manager's Estoc and Productors",
            roles: ['member', 'manager', 'finance', 'catalogue', 'producer'],
            expected: [
                home,
                memberGroup,
                managerCooperative,
                managerCatalogue,
                producerGroup,
                administration,
            ],
        },
    ])('$name', ({ roles, expected }) => {
        expect(menuFor(...roles)).toEqual(expected);

        const ids = new Map(
            sectionMap
                .flatMap((group) => group.sections)
                .map((section) => [section.title, section.id]),
        );
        const items = navigationItemsFor(roles.map((role) => ({ role })));
        expect(items.map((item) => item.id)).toEqual(
            items.map((item) => ids.get(item.title)),
        );
    });

    it('gives no two sections of the map the same icon', () => {
        const icons = sectionMap.flatMap((group) =>
            group.sections.map((section) => section.icon),
        );

        expect(new Set(icons).size).toBe(icons.length);
    });
});
