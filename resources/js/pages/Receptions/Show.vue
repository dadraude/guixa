<script setup lang="ts">
import { formatPickupDate, formatQuantity } from '@/lib/locale';
import { trans } from 'laravel-vue-i18n';
import { Form, Head, router, usePage } from '@inertiajs/vue3';
import { computed, ref } from 'vue';
import ReceptionAllocationController from '@/actions/App/Http/Controllers/Manage/ReceptionAllocationController';
import ReceptionDistributionController from '@/actions/App/Http/Controllers/Manage/ReceptionDistributionController';
import ReceptionProductController from '@/actions/App/Http/Controllers/Manage/ReceptionProductController';
import ReceptionReceivedController from '@/actions/App/Http/Controllers/Manage/ReceptionReceivedController';
import ReceptionValidationController from '@/actions/App/Http/Controllers/Manage/ReceptionValidationController';
import ReceptionCycleController from '@/actions/App/Http/Controllers/Receptions/ReceptionCycleController';
import AddAllocationForm from '@/components/reception/AddAllocationForm.vue';
import AllocationRow from '@/components/reception/AllocationRow.vue';
import ReceivedTotalForm from '@/components/reception/ReceivedTotalForm.vue';
import FormSelect from '@/components/FormSelect.vue';
import DetailPageHeader from '@/components/detail/DetailPageHeader.vue';
import KeyFigures from '@/components/detail/KeyFigures.vue';
import type { KeyFigure } from '@/components/detail/KeyFigures.vue';
import SectionCard from '@/components/detail/SectionCard.vue';
import InputError from '@/components/InputError.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useReceptionSaves } from '@/composables/useReceptionSaves';

const props = defineProps<{
    reception: App.Http.ReceptionRow;
    distribution: {
        validated: boolean;
        distributed: boolean;
        settled: boolean;
        closed?: boolean;
    };
    can: {
        edit: boolean;
        validate: boolean;
        distribute: boolean;
        reopen: boolean;
    };
    households: App.Http.HouseholdOptionRow[];
}>();

defineOptions({
    layout: {
        breadcrumbs: [
            { title: 'Receptions', href: ReceptionCycleController.index() },
        ],
    },
});

const page = usePage();
// One queue for the whole page: concurrent visits would cancel each other.
const saves = useReceptionSaves();
// An allocation refusal stays the page's error, even after a queued total replaces the page props.
const domainError = computed(
    () =>
        (page.props.errors as Record<string, string>).domain ??
        saves.errors.get('allocation'),
);
// Only the last total sent takes focus back: an earlier one ends with the queue still running.
const lastTotal = ref<string>();
// Allocation controls are disabled while saving, so at most one allocation is ever queued.
const allocating = ref<string>();
const isAllocating = (productId: string) =>
    saves.pending.has('allocation') && allocating.value === productId;
const clearAllocationError = () => saves.errors.delete('allocation');
const reopening = ref(false);
const processing = computed(() => saves.saving.value || reopening.value);

const setReceived = (
    productId: string,
    received: string,
    overwriteManual: boolean,
) => {
    clearAllocationError();
    lastTotal.value = productId;
    saves.submit({
        key: productId,
        url: ReceptionReceivedController.update.url({
            cycle: props.reception.cycleId,
            producer: props.reception.producerId,
            product: productId,
        }),
        data: { received, overwrite_manual: overwriteManual },
        errorBag: 'received-' + productId,
        failure: trans('Could not save the received total.'),
    });
};

const setAllocation = (
    productId: string,
    householdId: string,
    quantity: string,
) => {
    allocating.value = productId;
    saves.submit({
        key: 'allocation',
        url: ReceptionAllocationController.update.url({
            cycle: props.reception.cycleId,
            producer: props.reception.producerId,
            product: productId,
            household: householdId,
        }),
        data: { quantity },
    });
};

const routeParams = computed(() => ({
    cycle: props.reception.cycleId,
    producer: props.reception.producerId,
}));
const validateReception = computed(() =>
    ReceptionValidationController.store.form(routeParams.value),
);
const distribute = computed(() =>
    ReceptionDistributionController.store.form(routeParams.value),
);
const reopen = computed(() =>
    ReceptionDistributionController.destroy.form(routeParams.value),
);
const reopenReception = () =>
    router.visit(reopen.value.action, {
        method: reopen.value.method,
        preserveScroll: true,
        onStart: () => (reopening.value = true),
        onFinish: () => (reopening.value = false),
    });
const breadcrumbs = computed(() => [
    { title: trans('Receptions'), href: ReceptionCycleController.index() },
    {
        title: trans('Reception: :producer', {
            producer: props.reception.producerName,
        }),
        href: '',
    },
]);
const status = computed(() => {
    if (props.distribution.distributed)
        return {
            label: trans('Distributed: this reception is read-only'),
            tone: 'neutral' as const,
            test: 'distributed',
        };
    if (props.distribution.validated)
        return {
            label: trans('Validated'),
            tone: 'success' as const,
            test: 'validated',
        };

    return undefined;
});
const figures = computed<KeyFigure[]>(() => {
    const total = props.reception.products.length;
    if (total === 0) return [];
    const balanced = props.reception.products.filter(
        (product) => product.balancedForDistribution,
    ).length;

    return [
        {
            key: 'balanced',
            label: trans('Balanced products'),
            value: trans(':balanced of :total', {
                balanced: String(balanced),
                total: String(total),
            }),
            attention: balanced < total ? trans('Not balanced') : undefined,
        },
    ];
});
const settles = computed(() => props.can.validate || props.can.distribute);
const readyToDistribute = computed(
    () =>
        props.can.distribute &&
        props.reception.products.every(
            (product) => product.balancedForDistribution,
        ),
);

const unorderedProductOptions = computed(() =>
    props.reception.unorderedOptions.map((option) => ({
        value: option.productId,
        label: `${option.name} (${option.unit})`,
    })),
);

const addProduct = computed(() =>
    ReceptionProductController.store.form({
        cycle: props.reception.cycleId,
        producer: props.reception.producerId,
    }),
);
</script>

<template>
    <Head
        :title="
            trans('Reception :producer', { producer: reception.producerName })
        "
    />

    <div class="pilot-page pilot-layout-page pilot-manager-page detail-page">
        <DetailPageHeader
            :breadcrumbs="breadcrumbs"
            :title="
                trans('Reception: :producer', {
                    producer: reception.producerName,
                })
            "
            :status="status"
            :context="
                trans(
                    'Pickup :date. Check what arrived and share it among the households.',
                    { date: formatPickupDate(reception.pickupDate) },
                )
            "
        >
            <template v-if="settles" #primary>
                <div class="detail-primary" data-test="distribution">
                    <Form
                        v-if="can.validate"
                        v-bind="validateReception"
                        @success="clearAllocationError"
                        :options="{ preserveScroll: true }"
                        v-slot="{ processing: validating }"
                        data-test="validate-form"
                    >
                        <Button type="submit" :disabled="validating">
                            {{ trans('Validate reception') }}
                        </Button>
                    </Form>
                    <template v-else>
                        <Form
                            v-bind="distribute"
                            @success="clearAllocationError"
                            :options="{ preserveScroll: true }"
                            v-slot="{ processing: distributing }"
                            data-test="distribute-form"
                        >
                            <Button
                                type="submit"
                                :disabled="distributing || !readyToDistribute"
                                :aria-describedby="
                                    readyToDistribute
                                        ? undefined
                                        : 'distribute-hint'
                                "
                            >
                                {{ trans('Mark as distributed') }}
                            </Button>
                        </Form>
                        <p
                            v-if="!readyToDistribute"
                            id="distribute-hint"
                            class="text-sm text-muted-foreground"
                            data-test="distribute-hint"
                        >
                            {{
                                trans(
                                    'Distribute once the reception is validated and every product is balanced. Changing a received total clears the validation.',
                                )
                            }}
                        </p>
                    </template>
                </div>
            </template>
            <template v-if="can.reopen" #more>
                <DropdownMenuItem
                    :disabled="processing"
                    data-test="reopen-reception"
                    @select="reopenReception"
                >
                    {{ trans('Reopen reception') }}
                </DropdownMenuItem>
            </template>
        </DetailPageHeader>

        <InputError :message="domainError" data-test="domain-error" />

        <p
            v-if="reception.products.length === 0"
            class="text-sm text-muted-foreground"
            data-test="no-products"
        >
            {{ trans('Nothing was ordered from this producer.') }}
        </p>

        <KeyFigures :figures="figures" />

        <SectionCard
            v-for="product in reception.products"
            :key="product.productId"
            :title="product.name"
            :data-test="`product-${product.productId}`"
        >
            <template #meta>
                <Badge
                    v-if="product.balanced"
                    variant="secondary"
                    data-test="balanced"
                >
                    {{ trans('Balanced') }}
                </Badge>
                <Badge
                    v-else
                    variant="destructive"
                    class="max-w-full min-w-0 break-words whitespace-normal"
                    data-test="unbalanced"
                >
                    {{
                        trans('Unbalanced by :quantity :unit', {
                            quantity: formatQuantity(product.difference),
                            unit: product.unit,
                        })
                    }}
                </Badge>
                <Badge
                    v-if="product.hasAdjustments"
                    variant="outline"
                    class="max-w-full min-w-0 break-words whitespace-normal"
                    data-test="adjusted"
                >
                    {{
                        trans(
                            'Actual quantity differs from the allocation: this blocks nothing',
                        )
                    }}
                </Badge>
            </template>

            <dl
                class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2 text-sm"
            >
                <div>
                    <dt class="text-muted-foreground">
                        {{ trans('Ordered') }}
                    </dt>
                    <dd data-test="ordered">
                        {{ formatQuantity(product.ordered) }} {{ product.unit }}
                    </dd>
                </div>
                <div>
                    <dt class="text-muted-foreground">
                        {{ trans('Received') }}
                    </dt>
                    <dd data-test="received">
                        {{ formatQuantity(product.received) }}
                        {{ product.unit }}
                    </dd>
                </div>
                <div>
                    <dt class="text-muted-foreground">
                        {{ trans('Allocated') }}
                    </dt>
                    <dd data-test="allocated">
                        {{ formatQuantity(product.allocated) }}
                        {{ product.unit }}
                    </dd>
                </div>
                <div v-if="product.hasAdjustments">
                    <dt class="text-muted-foreground">
                        {{ trans('Actual') }}
                    </dt>
                    <dd data-test="delivered">
                        {{ formatQuantity(product.delivered) }}
                        {{ product.unit }}
                    </dd>
                </div>
            </dl>

            <Form
                v-if="can.edit && product.nobodyOrdered"
                v-bind="addProduct"
                :options="{ preserveScroll: true }"
                @success="clearAllocationError"
                class="flex flex-wrap items-end gap-2"
                :data-test="`unordered-total-${product.productId}`"
                v-slot="{ processing: saving }"
            >
                <input
                    type="hidden"
                    name="product_id"
                    :value="product.productId"
                />
                <div class="grid max-w-full min-w-0 grid-cols-1 gap-1">
                    <label
                        class="text-sm"
                        :for="`unordered-received-${product.productId}`"
                    >
                        {{
                            trans(
                                'Nobody ordered this product, so the received total is not shared out: allocate it by hand below.',
                            )
                        }}
                    </label>
                    <Input
                        :id="`unordered-received-${product.productId}`"
                        name="received"
                        inputmode="decimal"
                        :default-value="product.received"
                        class="w-32 max-w-full"
                    />
                </div>
                <Button
                    type="submit"
                    size="sm"
                    class="h-auto min-h-11 max-w-full whitespace-normal"
                    :disabled="saving"
                >
                    {{ trans('Set received total') }}
                </Button>
            </Form>
            <ReceivedTotalForm
                v-else-if="can.edit"
                :product="product"
                :processing="saves.pending.has(product.productId)"
                :blocked="isAllocating(product.productId)"
                :restores-focus="lastTotal === product.productId"
                :interrupted="saves.interrupted.has(product.productId)"
                :error="saves.errors.get(product.productId)"
                @save="
                    (received, overwriteManual) =>
                        setReceived(
                            product.productId,
                            received,
                            overwriteManual,
                        )
                "
            />

            <ul class="divide-y">
                <AllocationRow
                    v-for="allocation in product.allocations"
                    :key="allocation.householdId"
                    :product-id="product.productId"
                    :unit="product.unit"
                    :allocation="allocation"
                    :processing="processing"
                    :readonly="!can.edit"
                    @save="
                        (householdId, quantity) =>
                            setAllocation(
                                product.productId,
                                householdId,
                                quantity,
                            )
                    "
                />
            </ul>

            <AddAllocationForm
                v-if="can.edit"
                :product="product"
                :households="households"
                :processing="processing"
                @allocate="
                    (householdId, quantity) =>
                        setAllocation(product.productId, householdId, quantity)
                "
            />
        </SectionCard>

        <SectionCard
            v-if="can.edit && reception.unorderedOptions.length > 0"
            :title="trans('Add a product nobody ordered')"
        >
            <Form
                v-bind="addProduct"
                :options="{ preserveScroll: true }"
                @success="clearAllocationError"
                class="flex flex-wrap items-end gap-2"
                data-test="add-product"
                v-slot="{ errors, processing }"
            >
                <div class="grid gap-1">
                    <label class="text-sm font-medium" for="unordered-product">
                        {{ trans('Add a product nobody ordered') }}
                    </label>
                    <FormSelect
                        id="unordered-product"
                        name="product_id"
                        required
                        :options="unorderedProductOptions"
                        :default-value="unorderedProductOptions[0]?.value"
                        class="w-full min-w-0 sm:w-fit sm:min-w-44"
                    />
                </div>
                <Input
                    name="received"
                    inputmode="decimal"
                    :placeholder="trans('Received')"
                    :aria-label="trans('Received total')"
                    class="w-28"
                />
                <Button type="submit" :disabled="processing">{{
                    trans('Add product')
                }}</Button>
                <InputError :message="errors.product_id" />
            </Form>
        </SectionCard>
    </div>
</template>
