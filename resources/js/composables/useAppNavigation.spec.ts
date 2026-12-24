import { describe, expect, it } from 'vite-plus/test';
import {
    currentNavigationItem,
    navigationItemsFor,
} from '@/composables/useAppNavigation';

describe('shared app navigation', () => {
    it('keeps the parent destination selected on detail pages', () => {
        const items = navigationItemsFor([{ role: 'manager' }]);
        const memberItems = navigationItemsFor([{ role: 'member' }]);

        expect(
            currentNavigationItem(
                items,
                '/manage/stock/12345678-1234-1234-1234-123456789abc/movements',
            )?.title,
        ).toBe('Stock');
        expect(
            currentNavigationItem(items, '/manage/stockroom'),
        ).toBeUndefined();
        expect(
            currentNavigationItem(items, '/finance/baskets/example')?.title,
        ).toBe('Baskets');
        expect(
            currentNavigationItem(memberItems, '/baskets/example')?.title,
        ).toBe('My baskets');
    });

    it("keeps a Finance-only account's Estoc selected on a product history", () => {
        const finance = navigationItemsFor([{ role: 'finance' }]);
        const history =
            '/finance/stock/12345678-1234-1234-1234-123456789abc/movements';

        expect(currentNavigationItem(finance, history)?.title).toBe('Stock');
    });

    it("marks nothing for a Finance-only account on a household's wallet, and Households for a manager", () => {
        const wallet =
            '/finance/households/12345678-1234-1234-1234-123456789abc/wallet';

        expect(
            currentNavigationItem(
                navigationItemsFor([{ role: 'manager' }]),
                wallet,
            )?.title,
        ).toBe('Households');
        expect(
            currentNavigationItem(
                navigationItemsFor([{ role: 'finance' }]),
                wallet,
            ),
        ).toBeUndefined();
    });

    it('keeps Producers and Return items selected on the Catàleg pages', () => {
        expect(
            currentNavigationItem(
                navigationItemsFor([{ role: 'manager' }]),
                '/catalogue/producers/12345678-1234-1234-1234-123456789abc/products',
            )?.title,
        ).toBe('Producers');
        expect(
            currentNavigationItem(
                navigationItemsFor([{ role: 'catalogue' }]),
                '/catalogue/producers/12345678-1234-1234-1234-123456789abc/products',
            )?.title,
        ).toBe('Producers');
        expect(
            currentNavigationItem(
                navigationItemsFor([{ role: 'manager' }]),
                '/catalogue/return-items',
            )?.title,
        ).toBe('Return items');
    });
});
