import {
    Boxes,
    CalendarDays,
    ClipboardList,
    Home,
    LayoutGrid,
    Package,
    PackageCheck,
    ReceiptText,
    Settings,
    ShieldCheck,
    ShoppingBasket,
    Store,
    Timer,
    Undo2,
    UserCog,
    Wallet,
    Wheat,
} from '@lucide/vue';
import type { LucideIcon } from '@lucide/vue';
import CatalogueProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ReturnItemController from '@/actions/App/Http/Controllers/Catalogue/ReturnItemController';
import BasketController from '@/actions/App/Http/Controllers/Finance/BasketController';
import FinanceStockController from '@/actions/App/Http/Controllers/Finance/StockController';
import AccountController from '@/actions/App/Http/Controllers/Manage/AccountController';
import CycleController from '@/actions/App/Http/Controllers/Manage/CycleController';
import HouseholdController from '@/actions/App/Http/Controllers/Manage/HouseholdController';
import ProducerController from '@/actions/App/Http/Controllers/Manage/ProducerController';
import RoleController from '@/actions/App/Http/Controllers/Manage/RoleController';
import SettingsController from '@/actions/App/Http/Controllers/Manage/SettingsController';
import StockProductController from '@/actions/App/Http/Controllers/Manage/StockProductController';
import MemberBasketController from '@/actions/App/Http/Controllers/Member/BasketController';
import OrderController from '@/actions/App/Http/Controllers/OrderController';
import CutoffController from '@/actions/App/Http/Controllers/Producer/CutoffController';
import ProductController from '@/actions/App/Http/Controllers/Producer/ProductController';
import ReceptionCycleController from '@/actions/App/Http/Controllers/Receptions/ReceptionCycleController';
import StockController from '@/actions/App/Http/Controllers/StockController';
import WalletController from '@/actions/App/Http/Controllers/WalletController';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

/** Where a section leads for the listed roles; no roles means everyone. */
export type Destination = {
    roles?: readonly string[];
    href: NavItem['href'];
    alsoActiveOn?: string[];
};
export type SectionDefinition = {
    id: string;
    title: string;
    icon: LucideIcon;
    destinations: Destination[];
};
export type GroupDefinition = {
    id: string;
    title?: string;
    collapsible?: boolean;
    sections: SectionDefinition[];
};

const section = (
    id: string,
    title: string,
    icon: LucideIcon,
    ...destinations: Destination[]
): SectionDefinition => ({ id, title, icon, destinations });

const member = ['member'];
const manager = ['manager'];
const producer = ['producer'];
const managerOrFinance = ['manager', 'finance'];
const managerOrCatalogue = ['manager', 'catalogue'];

/**
 * The menu's groups and sections, in the order of 006's section map. A section
 * takes its first destination that the person's roles open.
 */
export const sectionMap: readonly GroupDefinition[] = [
    {
        id: 'home',
        sections: [
            section('dashboard', 'Dashboard', LayoutGrid, {
                href: dashboard(),
            }),
        ],
    },
    {
        id: 'household',
        title: 'My household',
        sections: [
            section('orders', 'Orders', ClipboardList, {
                roles: member,
                href: OrderController.index(),
                alsoActiveOn: ['/cycles'],
            }),
            section('my-baskets', 'My baskets', ShoppingBasket, {
                roles: member,
                href: MemberBasketController.index(),
            }),
            section('stock-catalogue', 'Stock catalogue', Store, {
                roles: member,
                href: StockController.index(),
            }),
            section('wallet', 'Wallet', Wallet, {
                roles: member,
                href: WalletController.show(),
            }),
        ],
    },
    {
        id: 'cooperative',
        title: 'Cooperative',
        sections: [
            section('cycles', 'Cycles', CalendarDays, {
                roles: manager,
                href: CycleController.index(),
            }),
            section('receptions', 'Receptions', PackageCheck, {
                roles: ['manager', 'finance', 'receiver'],
                href: ReceptionCycleController.index(),
            }),
            section('baskets', 'Baskets', ReceiptText, {
                roles: managerOrFinance,
                href: BasketController.index(),
            }),
            section('households', 'Households', Home, {
                roles: manager,
                href: HouseholdController.index(),
                alsoActiveOn: ['/finance/households'],
            }),
        ],
    },
    {
        id: 'catalogue',
        title: 'Catalog and stock',
        sections: [
            section(
                'producers',
                'Producers',
                Wheat,
                {
                    roles: manager,
                    href: ProducerController.index(),
                    alsoActiveOn: ['/catalogue'],
                },
                {
                    roles: ['catalogue'],
                    href: CatalogueProducerController.index(),
                    alsoActiveOn: ['/catalogue/stock'],
                },
            ),
            section(
                'stock',
                'Stock',
                Boxes,
                {
                    roles: manager,
                    href: StockProductController.index(),
                    alsoActiveOn: ['/finance/stock'],
                },
                {
                    roles: ['finance'],
                    href: FinanceStockController.index(),
                    alsoActiveOn: ['/finance/stock'],
                },
            ),
            section('return-items', 'Return items', Undo2, {
                roles: managerOrCatalogue,
                href: ReturnItemController.index(),
            }),
        ],
    },
    {
        id: 'production',
        title: 'Production',
        sections: [
            section('products', 'Products', Package, {
                roles: producer,
                href: ProductController.index(),
                alsoActiveOn: ['/producer/stock'],
            }),
            section('default-cutoff', 'Default cutoff', Timer, {
                roles: producer,
                href: CutoffController.show(),
            }),
        ],
    },
    {
        id: 'administration',
        title: 'Administration',
        collapsible: true,
        sections: [
            section('accounts', 'Accounts', UserCog, {
                roles: manager,
                href: AccountController.index(),
            }),
            section('roles', 'Roles', ShieldCheck, {
                roles: manager,
                href: RoleController.index(),
            }),
            section('settings', 'Settings', Settings, {
                roles: manager,
                href: SettingsController.show(),
            }),
        ],
    },
];
