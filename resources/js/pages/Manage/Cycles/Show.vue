<script setup lang="ts">
import { formatPickupDate, formatQuantity } from '@/lib/locale';
import { Head, Link } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { computed, shallowRef, useTemplateRef } from 'vue';
import CycleController from '@/actions/App/Http/Controllers/Manage/CycleController';
import CycleManageDialog from './CycleManageDialog.vue';
import DetailPageHeader from '@/components/detail/DetailPageHeader.vue';
import KeyFigures from '@/components/detail/KeyFigures.vue';
import type { KeyFigure } from '@/components/detail/KeyFigures.vue';
import SectionCard from '@/components/detail/SectionCard.vue';
import { Button } from '@/components/ui/button';

type Participant = App.Http.CycleRow['participants'][number];

const props = defineProps<{
    cycle: App.Http.CycleRow;
    summary: App.Http.CycleSummaryRow;
    containers: App.Http.ContainerCountRow;
    pendingCollections: { count: number; href: string | null };
}>();

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Cycles', href: CycleController.index() }],
    },
});

const title = computed(() =>
    trans('Pickup :date', {
        date: formatPickupDate(props.summary.pickupDate),
    }),
);
const breadcrumbs = computed(() => [
    { title: trans('Cycles'), href: CycleController.index() },
    { title: title.value, href: '' },
]);
const status = computed(() => {
    if (props.cycle.cancelled)
        return { label: trans('Cancelled'), tone: 'danger' as const };
    if (props.cycle.closed)
        return { label: trans('Closed'), tone: 'neutral' as const };

    return { label: trans('Open'), tone: 'success' as const };
});
const manageable = computed(
    () => !props.cycle.cancelled && !props.cycle.closed,
);

const figures = computed<KeyFigure[]>(() => {
    if (props.summary.cancelled) return [];

    return [
        {
            key: 'producers',
            label: trans('Producers with orders'),
            value: props.summary.producers.length,
        },
        {
            key: 'containers',
            label: trans('Containers to collect'),
            value: formatQuantity(String(props.containers.total)),
        },
        {
            key: 'pending-collections',
            label: trans('Pending collections'),
            value: props.pendingCollections.count,
            href: props.pendingCollections.href ?? undefined,
        },
    ];
});

const manageableParticipant = (producerId: string) =>
    manageable.value
        ? props.cycle.participants.find(
              (participant) =>
                  participant.producerId === producerId &&
                  participant.participating,
          )
        : undefined;

const manageLabel = (producerName: string) =>
    trans('Manage :producer · :date', {
        producer: producerName,
        date: formatPickupDate(props.cycle.pickupDate),
    });

const manageOpen = shallowRef(false);
const selectedParticipant = shallowRef<Participant | null>(null);
const dialogTrigger = shallowRef<HTMLElement | null>(null);

function openManage(participant: Participant | null, event: MouseEvent) {
    dialogTrigger.value = event.currentTarget as HTMLElement;
    selectedParticipant.value = participant;
    manageOpen.value = true;
}

const page = useTemplateRef<HTMLElement>('page');

// D30: when the action's reload removed the opener, the dialog has nowhere to return focus to. The dialog reports
// its close once more after it has left the top layer, which is when the title can take focus.
function closeManage() {
    manageOpen.value = false;
    if (dialogTrigger.value?.isConnected) return;
    const heading = page.value?.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus();
}
</script>

<template>
    <Head
        :title="
            trans('Cycle :date', { date: formatPickupDate(summary.pickupDate) })
        "
    />

    <div
        ref="page"
        class="pilot-page pilot-layout-page pilot-manager-page detail-page"
    >
        <DetailPageHeader
            :breadcrumbs="breadcrumbs"
            :title="title"
            :status="{ ...status, test: 'cycle-status' }"
            :context="trans('What was ordered, per producer and product')"
        >
            <template v-if="manageable" #primary>
                <Button
                    type="button"
                    data-test="manage-cycle"
                    @click="openManage(null, $event)"
                    >{{ trans('Manage cycle') }}</Button
                >
            </template>
        </DetailPageHeader>

        <p
            v-if="summary.cancelled"
            class="text-sm text-muted-foreground"
            data-test="cancelled-notice"
        >
            {{ trans('Cancelled. This cycle has no totals.') }}
        </p>

        <p
            v-else-if="summary.producers.length === 0"
            class="text-sm text-muted-foreground"
            data-test="no-orders"
        >
            {{ trans('Nobody has ordered yet.') }}
        </p>

        <KeyFigures :figures="figures">
            <template #link="{ figure }">
                <Link
                    :href="figure.href!"
                    :aria-label="
                        trans('Pending collections: :count', {
                            count: String(figure.value),
                        })
                    "
                    data-test="pending-collections"
                    >{{ figure.value }}</Link
                >
            </template>
        </KeyFigures>

        <SectionCard
            v-if="!summary.cancelled"
            :title="trans('Containers to collect')"
            data-test="container-counts"
        >
            <p data-test="container-total">
                {{
                    trans('Cycle total: :count', {
                        count: formatQuantity(String(containers.total)),
                    })
                }}
            </p>
            <ul class="pilot-list">
                <li
                    v-for="household in containers.households"
                    :key="household.householdId"
                    class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"
                    :data-test="`container-household-${household.householdId}`"
                >
                    <span class="min-w-0 break-words">{{
                        household.householdName
                    }}</span>
                    <span class="shrink-0">{{
                        formatQuantity(String(household.count))
                    }}</span>
                    <span
                        class="min-w-0 break-words text-muted-foreground"
                        :data-test="`container-balance-${household.householdId}`"
                        >{{
                            trans('Containers to return: :count', {
                                count: formatQuantity(
                                    String(household.balance),
                                ),
                            })
                        }}</span
                    >
                </li>
            </ul>
        </SectionCard>

        <SectionCard
            v-for="producer in summary.producers"
            :key="producer.producerId"
            :title="producer.producerName"
            :data-test="`producer-${producer.producerId}`"
        >
            <template v-if="manageableParticipant(producer.producerId)" #action>
                <Button
                    type="button"
                    variant="outline"
                    class="min-h-11 min-w-11"
                    :aria-label="manageLabel(producer.producerName)"
                    :data-test="`manage-${producer.producerId}`"
                    @click="
                        openManage(
                            manageableParticipant(producer.producerId) ?? null,
                            $event,
                        )
                    "
                    >{{ trans('Manage') }}</Button
                >
            </template>
            <ul class="pilot-list">
                <li
                    v-for="product in producer.products"
                    :key="product.productId"
                    class="flex flex-col gap-2"
                    :data-test="`product-${product.productId}`"
                >
                    <div class="flex justify-between gap-2 font-medium">
                        <span>{{ product.name }}</span>
                        <span
                            >{{ formatQuantity(product.quantity) }}
                            {{ product.unit }}</span
                        >
                    </div>
                    <ul class="text-sm text-muted-foreground">
                        <li
                            v-for="household in product.households"
                            :key="household.householdId"
                            class="flex justify-between gap-2"
                        >
                            <span>{{ household.householdName }}</span>
                            <span>{{
                                formatQuantity(household.quantity)
                            }}</span>
                        </li>
                    </ul>
                </li>
            </ul>
        </SectionCard>

        <CycleManageDialog
            :open="manageOpen"
            :cycle="cycle"
            :participant="selectedParticipant"
            :return-focus-to="dialogTrigger"
            @close="closeManage"
        />
    </div>
</template>
