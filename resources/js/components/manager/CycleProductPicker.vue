<script setup lang="ts">
import { ChevronDown } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed, ref, shallowRef } from 'vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Producer = App.Http.ProducerOptionRow;
type Product = Producer['products'][number];

const props = defineProps<{ producers: Producer[] }>();
const producerIds = ref<string[]>([]);
const overrides = ref(new Map<string, boolean>());
const search = shallowRef('');

const participants = computed(() =>
    props.producers.filter((producer) =>
        producerIds.value.includes(producer.id),
    ),
);
const allSelected = computed(
    () => participants.value.length === props.producers.length,
);
const products = computed(() =>
    participants.value.flatMap((producer) => producer.products),
);
const changes = computed(() =>
    products.value.filter((product) => selected(product) !== product.active),
);
const hasSearch = computed(() => products.value.length > 8);

function selected(product: Product) {
    return overrides.value.get(product.id) ?? product.active;
}

function toggleProduct(product: Product) {
    if (selected(product) === product.active) {
        overrides.value.set(product.id, !product.active);
    } else {
        overrides.value.delete(product.id);
    }
}

function resetProducer(producer: Producer) {
    for (const product of producer.products) {
        overrides.value.delete(product.id);
    }
    search.value = '';
}

function toggleProducers() {
    search.value = '';
    if (allSelected.value) {
        producerIds.value = [];
        overrides.value.clear();
        return;
    }
    producerIds.value = props.producers.map((producer) => producer.id);
}

function normalized(text: string) {
    return text
        .trim()
        .toLocaleLowerCase('ca')
        .normalize('NFD')
        .replace(/\p{M}/gu, '');
}

const groups = computed(() => {
    const query = hasSearch.value ? normalized(search.value) : '';
    return participants.value
        .map((producer) => ({
            ...producer,
            selectedCount: producer.products.filter(selected).length,
            visible: query
                ? producer.products.filter((product) =>
                      normalized(product.name).includes(query),
                  )
                : producer.products,
        }))
        .filter((group) => !query || group.visible.length > 0);
});
</script>

<template>
    <fieldset class="min-w-0 space-y-2">
        <legend class="text-sm font-semibold">
            {{ trans('Participating producers') }}
        </legend>
        <p v-if="producers.length === 0" class="text-sm text-muted-foreground">
            {{ trans('There are no active producers.') }}
        </p>
        <button
            v-if="producers.length > 1"
            type="button"
            class="min-h-11 text-start text-sm font-medium text-primary underline underline-offset-4"
            data-test="toggle-producers"
            @click="toggleProducers"
        >
            {{
                allSelected
                    ? trans('Clear producers')
                    : trans('Select all producers')
            }}
        </button>
        <div
            class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2"
        >
            <label
                v-for="producer in producers"
                :key="producer.id"
                class="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input px-4 py-2 text-sm font-medium has-checked:border-primary has-checked:bg-secondary has-checked:text-secondary-foreground"
            >
                <input
                    v-model="producerIds"
                    type="checkbox"
                    name="producer_ids[]"
                    :value="producer.id"
                    class="shrink-0 accent-primary"
                    @change="resetProducer(producer)"
                />
                <span class="wrap-anywhere">{{ producer.name }}</span>
            </label>
        </div>
    </fieldset>

    <section
        v-if="participants.length"
        class="space-y-4"
        aria-labelledby="cycle-products-title"
    >
        <div class="space-y-1">
            <h3 id="cycle-products-title" class="font-semibold">
                {{ trans('Cycle products') }}
            </h3>
            <p class="text-sm text-muted-foreground">
                {{
                    trans(
                        'Active weekly products are selected. Changes apply only to this cycle.',
                    )
                }}
            </p>
        </div>
        <div v-if="hasSearch" class="grid gap-2">
            <Label for="cycle-product-search">{{
                trans('Search products')
            }}</Label>
            <Input
                id="cycle-product-search"
                v-model="search"
                type="search"
                :placeholder="trans('Search by name')"
                @keydown.enter.prevent
            />
        </div>
        <p
            v-if="groups.length === 0"
            role="status"
            class="text-sm text-muted-foreground"
        >
            {{ trans('No products match the search.') }}
        </p>
        <details
            v-for="group in groups"
            :key="group.id + ':' + search"
            open
            class="group rounded-lg border bg-card"
        >
            <summary
                class="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-2"
            >
                <span class="min-w-0 font-semibold wrap-anywhere">{{
                    group.name
                }}</span>
                <span
                    class="flex items-center gap-2 text-sm text-muted-foreground"
                >
                    <span v-if="group.products.length" aria-live="polite">
                        {{
                            trans(':filtered of :total', {
                                filtered: String(group.selectedCount),
                                total: String(group.products.length),
                            })
                        }}
                    </span>
                    <ChevronDown
                        aria-hidden="true"
                        class="size-4 shrink-0 group-open:rotate-180"
                    />
                </span>
            </summary>
            <p
                v-if="group.products.length === 0"
                class="border-t p-4 text-sm text-muted-foreground"
            >
                {{ trans('This producer has no weekly products.') }}
            </p>
            <label
                v-for="product in group.visible"
                :key="product.id"
                class="flex min-w-0 cursor-pointer items-center gap-2 border-t px-4 py-2 text-sm"
            >
                <input
                    type="checkbox"
                    class="shrink-0 accent-primary"
                    :data-test="'product-' + product.id"
                    :checked="selected(product)"
                    @change="toggleProduct(product)"
                />
                <span
                    class="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2 gap-y-1 wrap-anywhere"
                >
                    <span>
                        {{ product.name }}
                        <span class="text-muted-foreground">
                            · {{ product.unit }}</span
                        >
                    </span>
                    <span
                        v-if="!product.active"
                        class="text-xs font-medium text-muted-foreground"
                    >
                        {{ trans('Inactive in the catalogue') }}
                    </span>
                </span>
            </label>
        </details>

        <!-- A search or a collapsed group must never change what is submitted. -->
        <input
            v-for="product in changes"
            :key="product.id"
            type="hidden"
            :name="
                product.active
                    ? 'excluded_product_ids[]'
                    : 'included_product_ids[]'
            "
            :value="product.id"
        />
        <p
            v-if="products.length && !products.some(selected)"
            role="status"
            class="text-sm font-medium"
        >
            {{ trans('No products selected for this cycle.') }}
        </p>
        <button
            v-if="changes.length"
            type="button"
            class="min-h-11 text-start text-sm font-medium text-primary underline underline-offset-4"
            data-test="restore-products"
            @click="overrides.clear()"
        >
            {{ trans('Restore active products') }}
        </button>
    </section>
</template>
