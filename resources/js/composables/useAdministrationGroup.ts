import { computed, ref, watch } from 'vue';

// Module state: the mobile sheet and the password confirmation remount the menu, and only a reload may reset the group.
const open = ref(false);
let lastSectionId: string | undefined;

export function useAdministrationGroup(
    currentSectionId: () => string | undefined,
    isAdministrationSection: () => boolean,
) {
    // A server render shares the module between people, so it only reads the starting rule.
    if (typeof window === 'undefined') {
        return {
            isOpen: computed(isAdministrationSection),
            toggle: () => {},
        };
    }

    // Keyed on the section, not the URL: a filter on the same page must not reopen a closed group.
    watch(
        currentSectionId,
        (id) => {
            if (id === lastSectionId) return;
            lastSectionId = id;
            if (isAdministrationSection()) open.value = true;
        },
        { immediate: true },
    );

    return {
        isOpen: computed(() => open.value),
        toggle: () => {
            open.value = !open.value;
        },
    };
}
