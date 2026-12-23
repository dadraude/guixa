// Match App\Http\RoleAreas so the fixture drawer always belongs to the account under review.
const areas: App.Http.RoleArea[] = [
    { role: 'member', label: 'Orders', href: '/' },
    { role: 'producer', label: 'Producer', href: '/producer/products' },
    { role: 'finance', label: 'Finance', href: '/finance/baskets' },
    { role: 'catalogue', label: 'Catalogue', href: '/catalogue/producers' },
    { role: 'receiver', label: 'Reception', href: '/receptions' },
    { role: 'manager', label: 'Management', href: '/manage/cycles' },
];

export const fixtureRoleAreas = (roles: readonly string[]) =>
    areas.filter((area) => roles.includes(area.role));
