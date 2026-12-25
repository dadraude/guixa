<script setup lang="ts">
import type { LucideIcon } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import {
    ListboxContent,
    ListboxFilter,
    ListboxItem,
    ListboxRoot,
} from 'reka-ui';
import { ref, useId, useTemplateRef, watch } from 'vue';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

defineProps<{
    open: boolean;
    results: {
        id: string;
        name: string;
        icon: LucideIcon;
        group?: string;
        isCurrent: boolean;
    }[];
}>();
const emit = defineEmits<{
    'update:open': [open: boolean];
    choose: [id: string];
    closeAutoFocus: [event: Event];
}>();
const query = defineModel<string>('query', { required: true });

const listId = useId();
const listbox = useTemplateRef('listbox');
// Also the listbox's value, so that the highlighted option is the one announced as selected.
const highlighted = ref<string>();

// Reka highlights the first option by itself only after typing.
watch(listbox, (mounted) => mounted?.highlightFirstItem());

// Reka drops the highlight when the pointer leaves the list; Enter would then have nowhere to go.
function keepHighlight() {
    if (highlighted.value) {
        listbox.value?.highlightItem(highlighted.value);
    }
}
</script>

<template>
    <Dialog :open="open" @update:open="emit('update:open', $event)">
        <!-- The rows override the dialog's grid so that only the result list shrinks and scrolls. -->
        <DialogContent
            class="max-h-11/12 grid-rows-[auto_minmax(0,1fr)] content-start"
            data-test="section-search-dialog"
            @close-auto-focus="emit('closeAutoFocus', $event)"
        >
            <!-- As tall as the close control needs, so that its focus ring stays clear of the field. -->
            <DialogTitle
                class="flex min-h-8 items-center pr-12 text-lg leading-tight font-semibold"
            >
                {{ trans('Search sections') }}
            </DialogTitle>
            <DialogDescription class="sr-only">
                {{ trans('Sections of your menu and your account pages') }}
            </DialogDescription>
            <ListboxRoot
                ref="listbox"
                :model-value="highlighted"
                selection-behavior="replace"
                highlight-on-hover
                class="flex min-h-0 flex-col gap-2"
                data-test="section-search-results"
                @highlight="highlighted = $event?.value as string"
                @leave="keepHighlight"
            >
                <!-- `data-slot="input"` borrows ui/input's theme styles: the Reka filter renders its own input. -->
                <ListboxFilter
                    v-model="query"
                    data-slot="input"
                    class="min-h-11 w-full shrink-0 px-4"
                    role="combobox"
                    :aria-label="trans('Search sections')"
                    :aria-expanded="results.length > 0"
                    :aria-controls="listId"
                    aria-autocomplete="list"
                    autocomplete="off"
                    spellcheck="false"
                />
                <!-- Always present, so that its changes are announced; shown only when there is nothing else to read. -->
                <p
                    role="status"
                    :class="results.length ? 'sr-only' : 'px-1 text-sm'"
                >
                    {{
                        results.length
                            ? trans('Results: :count', {
                                  count: `${results.length}`,
                              })
                            : trans('No section matches.')
                    }}
                </p>
                <ListboxContent
                    :id="listId"
                    :aria-label="trans('Results')"
                    class="flex min-h-0 flex-col gap-1 overflow-y-auto p-1"
                >
                    <ListboxItem
                        v-for="result in results"
                        :key="result.id"
                        :value="result.id"
                        :data-section="result.id"
                        class="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-md border-2 border-transparent px-2 py-2 data-[highlighted]:border-ring data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
                        @select.prevent="emit('choose', result.id)"
                    >
                        <component
                            :is="result.icon"
                            class="size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <span class="flex min-w-0 flex-col wrap-anywhere">
                            <span data-part="name" class="font-semibold">{{
                                result.name
                            }}</span>
                            <span
                                v-if="result.group"
                                data-part="group"
                                class="text-sm"
                                >{{ result.group }}</span
                            >
                            <span
                                v-if="result.isCurrent"
                                data-part="current"
                                class="text-sm"
                                >{{ trans('Current section') }}</span
                            >
                        </span>
                    </ListboxItem>
                </ListboxContent>
            </ListboxRoot>
        </DialogContent>
    </Dialog>
</template>
