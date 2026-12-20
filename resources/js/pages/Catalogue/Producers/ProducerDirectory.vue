<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ChevronDown, ChevronUp } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed, ref, watch } from 'vue';
import ProducerProductController from '@/actions/App/Http/Controllers/Catalogue/ProducerProductController';
import CatalogueFilters from '@/components/catalogue/CatalogueFilters.vue';
import StatusIndicator from '@/components/StatusIndicator.vue';
import { Button } from '@/components/ui/button';
import { useProductStatusChanges } from '@/composables/useProductStatusChanges';
import {
    foldSearch,
    initialFilters,
    matchesActivity,
    matchesMode,
    matchesName,
} from '@/lib/catalogueFilters';
import ProductStatusForm from './ProductStatusForm.vue';

const props = defineProps<{ producers: App.Http.ProducerRow[] }>();
const filters = ref(initialFilters());
const changes = useProductStatusChanges();
const expanded = ref(new Map<string, boolean>());
watch(filters, () => expanded.value.clear(), { deep: true });

const rows = computed(() => {
    const { search, activity, mode } = filters.value;
    const needle = foldSearch(search);
    return props.producers.flatMap((producer) => {
        if (!matchesActivity(producer.active, activity)) return [];

        const byProducer =
            matchesName(producer, needle) ||
            foldSearch(producer.accountEmail ?? '').includes(needle);
        const products = producer.products.filter(
            (product) =>
                matchesMode(product.stock, mode) &&
                (byProducer || matchesName(product, needle)),
        );
        if (!products.length && (!byProducer || mode !== 'all')) return [];

        return [
            {
                producer,
                products,
                weeklyCount: activeCount(products, false),
                stockCount: activeCount(products, true),
                open:
                    expanded.value.get(producer.id) ??
                    (mode !== 'all' || needle !== ''),
            },
        ];
    });
});

function activeCount(
    products: App.Http.ProducerRow['products'],
    stock: boolean,
) {
    let total = 0;
    let active = 0;
    for (const product of products) {
        if (product.stock !== stock) continue;
        total++;
        if (product.active) active++;
    }
    return total ? active + '/' + total : null;
}
</script>

<template>
    <p v-if="producers.length === 0" class="text-sm text-muted-foreground">
        {{ trans('No producers yet.') }}
    </p>
    <template v-else>
        <CatalogueFilters
            v-model="filters"
            directory
            :visible="rows.length"
            :total="producers.length"
        />
        <p
            v-if="rows.length === 0"
            class="pilot-layout-notice text-sm text-muted-foreground"
            data-test="no-matches"
        >
            {{ trans('No producers match the filters.') }}
        </p>
        <ul v-else class="pilot-list">
            <li
                v-for="{
                    producer,
                    products,
                    weeklyCount,
                    stockCount,
                    open,
                } in rows"
                :key="producer.id"
                class="grid gap-2"
                :data-test="'producer-' + producer.id"
            >
                <div class="flex flex-wrap items-center gap-2">
                    <div
                        class="mr-auto flex min-w-0 flex-wrap items-center gap-2"
                    >
                        <span
                            :id="'producer-name-' + producer.id"
                            class="font-semibold wrap-anywhere"
                            >{{ producer.name }}</span
                        >
                        <StatusIndicator
                            :label="
                                producer.active
                                    ? trans('Active')
                                    : trans('Deactivated')
                            "
                            :tone="producer.active ? 'success' : 'danger'"
                        />
                    </div>
                    <slot name="state" :producer="producer" />
                </div>
                <button
                    v-if="products.length"
                    type="button"
                    class="flex min-h-11 min-w-0 flex-wrap items-center gap-x-4 gap-y-1 justify-self-start py-2 text-left text-sm font-medium"
                    :aria-expanded="open"
                    :aria-describedby="'producer-name-' + producer.id"
                    :aria-controls="
                        open ? 'products-' + producer.id : undefined
                    "
                    :data-test="'quick-products-' + producer.id"
                    @click="expanded.set(producer.id, !open)"
                >
                    <span class="inline-flex items-center gap-2">
                        <component
                            :is="open ? ChevronUp : ChevronDown"
                            class="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        {{ trans('Active products') }}
                    </span>
                    <span
                        v-if="weeklyCount"
                        class="text-muted-foreground tabular-nums"
                        >{{ trans('Pre-order') }} {{ weeklyCount }}</span
                    >
                    <span
                        v-if="stockCount"
                        class="text-muted-foreground tabular-nums"
                        >{{ trans('Stock') }} {{ stockCount }}</span
                    >
                </button>
                <p v-else class="text-sm text-muted-foreground">
                    {{ trans('No products for this producer yet.') }}
                </p>
                <div
                    v-if="open && products.length"
                    :id="'products-' + producer.id"
                >
                    <p
                        v-if="!producer.active"
                        class="mb-2 text-sm text-muted-foreground"
                    >
                        {{
                            trans(
                                'This producer is deactivated. Pre-orders are closed, but active stock can still be sold at pickup.',
                            )
                        }}
                    </p>
                    <ul
                        class="divide-y border-t"
                        :aria-label="
                            trans('Products of :name', { name: producer.name })
                        "
                    >
                        <li
                            v-for="product in products"
                            :key="product.id"
                            class="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                            <div class="min-w-0">
                                <span class="font-medium">{{
                                    product.name
                                }}</span>
                                <p class="text-sm text-muted-foreground">
                                    {{
                                        product.stock
                                            ? trans('Stock')
                                            : trans('Pre-order')
                                    }}
                                    · {{ product.unit }}
                                </p>
                            </div>
                            <ProductStatusForm
                                :changes="changes"
                                :producer-id="producer.id"
                                :product="product"
                            />
                        </li>
                    </ul>
                </div>
                <div class="flex min-w-0 flex-wrap items-center gap-2">
                    <Button
                        as-child
                        variant="outline"
                        class="h-auto min-h-11 max-w-full min-w-0 py-2 text-center whitespace-normal"
                    >
                        <Link
                            :href="ProducerProductController.index(producer.id)"
                            :aria-label="
                                trans('View products of :name', {
                                    name: producer.name,
                                })
                            "
                        >
                            {{ trans('View products') }}
                        </Link>
                    </Button>
                    <slot name="actions" :producer="producer" />
                </div>
                <slot name="details" :producer="producer" />
            </li>
        </ul>
    </template>
</template>
