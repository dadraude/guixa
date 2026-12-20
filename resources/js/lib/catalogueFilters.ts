export type CatalogueFilters = {
    search: string;
    activity: string;
    mode: 'all' | 'weekly' | 'stock';
};

export const initialFilters = (): CatalogueFilters => ({
    search: '',
    activity: 'all',
    mode: 'all',
});

export function focusCatalogueSearch() {
    document.getElementById('catalogue-search')?.focus();
}

export const foldSearch = (text: string) =>
    text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

export function matchesName(
    record: { id: string; name: string },
    needle: string,
) {
    // A partial id would match unrelated products on short searches.
    return (
        foldSearch(record.name).includes(needle) ||
        record.id.toLocaleLowerCase() === needle
    );
}

export function matchesActivity(active: boolean, filter: string) {
    return filter === 'all' || active === (filter === 'active');
}

export function matchesMode(stock: boolean, mode: CatalogueFilters['mode']) {
    return mode === 'all' || stock === (mode === 'stock');
}
