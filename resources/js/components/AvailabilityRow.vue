<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';
import ProducerAvailabilityController from '@/actions/App/Http/Controllers/Catalogue/ProducerAvailabilityController';
import ActiveSwitch from '@/components/ActiveSwitch.vue';
import InputError from '@/components/InputError.vue';
import type { useProductStatusChanges } from '@/composables/useProductStatusChanges';
import { formatPickupDate } from '@/lib/locale';

const props = defineProps<{
    producerId: string;
    cycle: { cycleId: string; pickupDate: string; canChange: boolean };
    product: { productId: string; name: string; available: boolean };
    changes: ReturnType<typeof useProductStatusChanges>;
}>();

const params = computed(() => ({
    producer: props.producerId,
    cycle: props.cycle.cycleId,
    product: props.product.productId,
}));
const key = computed(() => Object.values(params.value).join('/'));
const pending = computed(() => props.changes.pending.has(key.value));
const next = computed(() => (props.product.available ? 0 : 1));
const state = computed(() =>
    trans(props.product.available ? 'Available' : 'Unavailable'),
);
// The queue posts no body, so the value travels in the action's query.
const action = computed(() =>
    ProducerAvailabilityController.update.form(params.value, {
        query: { available: next.value },
    }),
);
const accessibleName = computed(() => {
    const date = formatPickupDate(props.cycle.pickupDate);
    return `${trans('Available')}: ${props.product.name}, ${trans('Pickup :date', { date })}`;
});

function submit() {
    props.changes.submit(key.value, action.value.action);
}
</script>

<template>
    <li
        class="pilot-list-row flex-col items-stretch sm:flex-row sm:items-center"
        :data-test="`product-${product.productId}`"
    >
        <span class="min-w-0 font-medium wrap-anywhere">{{
            product.name
        }}</span>
        <span class="pilot-action-row max-w-full min-w-0">
            <form
                v-if="cycle.canChange"
                v-bind="action"
                :aria-busy="pending"
                class="pilot-status-switch-form"
                @submit.prevent="submit"
            >
                <input type="hidden" name="available" :value="next" />
                <span data-test="availability">
                    <ActiveSwitch
                        :id="product.productId"
                        :active="product.available"
                        :name="product.name"
                        :processing="pending"
                        :state-label="pending ? trans('Saving…') : state"
                        :accessible-name="accessibleName"
                        :test-id="`toggle-${product.productId}`"
                        class="sm:flex-row-reverse"
                    />
                </span>
            </form>
            <span
                v-else
                class="text-sm text-muted-foreground"
                data-test="availability"
            >
                {{ state }}
            </span>
            <InputError
                v-if="changes.errors.has(key)"
                :message="changes.errors.get(key)"
                role="alert"
                class="sm:order-first"
            />
        </span>
    </li>
</template>
