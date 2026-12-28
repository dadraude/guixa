<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import ProducerController from '@/actions/App/Http/Controllers/Catalogue/ProducerController';
import ProducerProductController from '@/actions/App/Http/Controllers/Catalogue/ProducerProductController';
import AvailabilityRow from '@/components/AvailabilityRow.vue';
import Heading from '@/components/Heading.vue';
import TextLink from '@/components/TextLink.vue';
import StatusIndicator from '@/components/StatusIndicator.vue';
import { useProductStatusChanges } from '@/composables/useProductStatusChanges';
import { formatPickupDate } from '@/lib/locale';

type CycleAvailability = {
    cycleId: string;
    pickupDate: string;
    canChange: boolean;
    products: {
        productId: string;
        name: string;
        unit: string;
        available: boolean;
    }[];
};

defineProps<{
    producer: { id: string; name: string; active: boolean };
    cycles: CycleAvailability[];
}>();

// One queue for the whole page: concurrent visits would cancel or overwrite each other.
const changes = useProductStatusChanges();

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});
</script>

<template>
    <Head :title="trans('Availability of :name', { name: producer.name })" />
    <div class="pilot-page pilot-layout-page pilot-manager-page">
        <div class="pilot-page-header">
            <Heading
                :title="trans('Availability of :name', { name: producer.name })"
                :description="
                    trans(
                        'Mark a product unavailable in a cycle until the producer order is sent',
                    )
                "
            />
            <TextLink
                variant="back"
                :href="ProducerProductController.index.url(producer.id)"
            >
                {{ trans('Back to products') }}
            </TextLink>
        </div>
        <StatusIndicator
            v-if="!producer.active"
            :label="trans('Deactivated')"
            tone="danger"
            class="self-start"
            data-test="producer-deactivated"
        />
        <p
            v-if="!producer.active"
            class="pilot-layout-notice text-sm text-muted-foreground"
        >
            {{ trans('A deactivated producer cannot be ordered from.') }}
        </p>
        <p
            v-if="cycles.length === 0"
            class="pilot-layout-notice text-sm text-muted-foreground"
            data-test="no-cycles"
        >
            {{ trans('No cycles are open for this producer.') }}
        </p>
        <section
            v-for="cycle in cycles"
            :key="cycle.cycleId"
            class="signed-in-form space-y-2"
            :data-test="`cycle-${cycle.cycleId}`"
        >
            <h2 class="font-semibold">
                {{
                    trans('Pickup :date', {
                        date: formatPickupDate(cycle.pickupDate),
                    })
                }}
            </h2>
            <p
                v-if="cycle.products.length === 0"
                class="pilot-layout-notice text-sm text-muted-foreground"
            >
                {{ trans('This producer has no active weekly products.') }}
            </p>
            <ul
                v-else
                class="pilot-layout-panel pilot-cycle-products divide-y overflow-hidden"
            >
                <AvailabilityRow
                    v-for="product in cycle.products"
                    :key="`${producer.id}/${cycle.cycleId}/${product.productId}`"
                    :producer-id="producer.id"
                    :cycle="cycle"
                    :product="product"
                    :changes="changes"
                />
            </ul>
        </section>
    </div>
</template>
