<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';
import FormSelect from '@/components/FormSelect.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { focusCatalogueSearch, initialFilters } from '@/lib/catalogueFilters';
import type { CatalogueFilters } from '@/lib/catalogueFilters';
import { formatQuantity } from '@/lib/locale';

defineProps<{
    directory?: boolean;
    visible: number;
    total: number;
}>();
const filters = defineModel<CatalogueFilters>({ required: true });
const filtering = computed(
    () =>
        filters.value.search !== '' ||
        filters.value.mode !== 'all' ||
        filters.value.activity !== 'all',
);
const modes = computed(() => [
    { value: 'all' as const, label: trans('All types') },
    { value: 'weekly' as const, label: trans('Pre-order') },
    { value: 'stock' as const, label: trans('Stock') },
]);

function clearFilters() {
    filters.value = initialFilters();
    focusCatalogueSearch();
}
</script>

<template>
    <div class="grid min-w-0 gap-4">
        <div class="flex flex-wrap items-end gap-4">
            <div class="grid min-w-0 flex-[2_1_16rem] gap-2">
                <Label for="catalogue-search">
                    {{
                        directory
                            ? trans('Search producers or products')
                            : trans('Search products')
                    }}
                </Label>
                <Input
                    id="catalogue-search"
                    v-model="filters.search"
                    class="min-h-11"
                    type="search"
                    :placeholder="trans('Search by name or id')"
                />
            </div>
            <div class="grid min-w-0 flex-[1_1_11rem] gap-2">
                <Label for="catalogue-activity">
                    {{
                        directory
                            ? trans('Producer status')
                            : trans('Product status')
                    }}
                </Label>
                <FormSelect
                    id="catalogue-activity"
                    v-model="filters.activity"
                    class="w-full"
                    :options="[
                        { value: 'all' as const, label: trans('All') },
                        { value: 'active', label: trans('Active only') },
                        { value: 'inactive', label: trans('Deactivated only') },
                    ]"
                />
            </div>
            <div
                role="group"
                :aria-label="trans('Purchase type')"
                class="flex max-w-full flex-wrap gap-2"
            >
                <Button
                    v-for="mode in modes"
                    :key="mode.value"
                    type="button"
                    :variant="
                        filters.mode === mode.value ? 'default' : 'outline'
                    "
                    class="h-auto min-h-11 max-w-full min-w-0 px-2 py-2 whitespace-normal"
                    :aria-pressed="filters.mode === mode.value"
                    :data-test="'mode-' + mode.value"
                    @click="filters.mode = mode.value"
                >
                    {{ mode.label }}
                </Button>
            </div>
        </div>
        <div
            v-if="filtering"
            class="flex flex-wrap items-center justify-between gap-2"
        >
            <p class="text-sm text-muted-foreground tabular-nums" role="status">
                {{
                    trans(':filtered of :total', {
                        filtered: formatQuantity(String(visible)),
                        total: formatQuantity(String(total)),
                    })
                }}
            </p>
            <Button
                type="button"
                variant="ghost"
                class="h-auto min-h-11 max-w-full whitespace-normal"
                data-test="clear-filters"
                @click="clearFilters"
            >
                {{ trans('Clear filters') }}
            </Button>
        </div>
    </div>
</template>
