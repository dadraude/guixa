import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import { sectionMap } from '@/lib/sectionMap';
import type { Destination, SectionDefinition } from '@/lib/sectionMap';
import { toUrl } from '@/lib/utils';
import type { NavItem } from '@/types';

// A section's id outlives its translated title: it names the section to the menu and the search.
export type NavigationItem = NavItem & { id: string };

export type NavigationGroup = {
    id: string;
    title?: string;
    collapsible?: boolean;
    items: NavigationItem[];
};

// The first destination one of the roles opens wins; a section with none is left out.
function itemsFor(
    section: SectionDefinition,
    roles: ReadonlySet<string>,
): NavigationItem[] {
    const destination = section.destinations.find(
        (candidate: Destination) =>
            !candidate.roles || candidate.roles.some((role) => roles.has(role)),
    );

    if (!destination) {
        return [];
    }

    const { href, alsoActiveOn } = destination;

    const { id, title, icon } = section;

    return [{ id, title, icon, href, alsoActiveOn }];
}

export function navigationGroupsFor(
    areas: readonly { role: string }[],
): NavigationGroup[] {
    const roles = new Set(areas.map((area) => area.role));

    return sectionMap
        .map(({ id, title, collapsible, sections }) => ({
            id,
            title,
            collapsible,
            items: sections.flatMap((section) => itemsFor(section, roles)),
        }))
        .filter((group) => group.items.length > 0);
}

export function navigationItemsFor(
    areas: readonly { role: string }[],
): NavigationItem[] {
    return navigationGroupsFor(areas).flatMap((group) => group.items);
}

function pathOf(url: string): string {
    return new URL(url, 'http://localhost').pathname.replace(/\/$/, '') || '/';
}

export function currentNavigationItem(
    items: readonly NavItem[],
    currentUrl: string,
): NavItem | undefined {
    const currentPath = pathOf(currentUrl);

    const matchingDestination = (item: NavItem): string | undefined =>
        [pathOf(toUrl(item.href)), ...(item.alsoActiveOn ?? [])]
            .filter(
                (destination) =>
                    currentPath === destination ||
                    currentPath.startsWith(`${destination}/`),
            )
            .sort((left, right) => right.length - left.length)[0];

    return items
        .map((item) => ({ item, destination: matchingDestination(item) }))
        .filter(
            (match): match is { item: NavItem; destination: string } =>
                match.destination !== undefined,
        )
        .sort(
            (left, right) => right.destination.length - left.destination.length,
        )[0]?.item;
}

export function useAppNavigation() {
    const page = usePage();
    const areas = computed(() => page.props.roleAreas ?? []);
    const sections = computed(() => navigationGroupsFor(areas.value));
    const items = computed(() =>
        sections.value.flatMap((group) => group.items),
    );
    const currentItem = computed(() =>
        currentNavigationItem(items.value, page.url),
    );

    return { areas, sections, items, currentItem };
}
