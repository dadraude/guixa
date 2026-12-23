<script setup lang="ts">
import { Head, Link, router, usePage } from '@inertiajs/vue3';
import { ArrowLeft } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { computed, ref } from 'vue';
import BasketCollectionController from '@/actions/App/Http/Controllers/Member/BasketCollectionController';
import BasketController from '@/actions/App/Http/Controllers/Member/BasketController';
import WalletController from '@/actions/App/Http/Controllers/WalletController';
import Heading from '@/components/Heading.vue';
import KeyFigures from '@/components/detail/KeyFigures.vue';
import SectionCard from '@/components/detail/SectionCard.vue';
import AmountAdjustments from '@/components/baskets/AmountAdjustments.vue';
import BasketCollectionHistory from '@/components/baskets/BasketCollectionHistory.vue';
import WeeklyLines from '@/components/baskets/WeeklyLines.vue';
import StockLines from '@/components/pickup/StockLines.vue';
import ReturnLines from '@/components/pickup/ReturnLines.vue';
import { euros } from '@/components/pickup/euros';
import InputError from '@/components/InputError.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const props = defineProps<{ basket: App.Http.BasketRow }>();
const figures = computed(() => [
    {
        key: 'balance',
        label: trans('Current balance'),
        value: euros(props.basket.balanceCents),
    },
    {
        key: 'total',
        label: trans('Basket total'),
        value: euros(props.basket.totalCents),
    },
    {
        key: 'projected',
        label: trans('Projected balance'),
        value:
            props.basket.projectedBalanceCents === null
                ? null
                : euros(props.basket.projectedBalanceCents),
    },
]);
const page = usePage();
const errors = computed(
    () => (page.props.errors ?? {}) as Record<string, string>,
);
const processing = ref(false);
const collect = () =>
    router.put(
        BasketCollectionController.update.url({ basket: props.basket.id }),
        {},
        {
            preserveScroll: true,
            onStart: () => (processing.value = true),
            onFinish: () => (processing.value = false),
        },
    );
const notices: Record<string, { test: string; text: string }> = {
    draft: {
        test: 'draft-preparation',
        text: trans('Draft basket in preparation.'),
    },
    reversed: {
        test: 'goods-reversed',
        text: trans('All goods were returned; nothing is left to collect.'),
    },
    collected: {
        test: 'collected',
        text: trans('This basket was collected.'),
    },
    nothing_to_collect: {
        test: 'nothing-to-collect',
        text: trans('There is nothing to collect in this basket.'),
    },
    cancelled: {
        test: 'cancelled',
        text: trans('This draft was cancelled.'),
    },
};
const statusLabels: Record<string, string> = {
    draft: trans('In preparation'),
    nothing_to_collect: trans('Nothing to collect'),
    reversed: trans('Goods fully reversed'),
    validated: trans('Pending collection'),
    collected: trans('Collected'),
    cancelled: trans('Cancelled basket'),
};
</script>

<template>
    <Head :title="trans('Basket: :name', { name: basket.householdName })" />
    <div class="pilot-page pilot-layout-page">
        <div class="pilot-page-header">
            <Heading
                :title="trans('Basket: :name', { name: basket.householdName })"
                :description="
                    !basket.weekly
                        ? trans('Independent basket')
                        : basket.late
                          ? trans('Late basket')
                          : trans('Weekly basket')
                "
            />
            <div class="pilot-action-row">
                <Badge
                    variant="secondary"
                    :data-test="`basket-status-${basket.status}`"
                    >{{ statusLabels[basket.status] ?? basket.status }}</Badge
                >
                <Link
                    :href="BasketController.index.url()"
                    class="pilot-back-link text-sm"
                    data-visual-page-focus-first
                >
                    <ArrowLeft class="size-4 shrink-0" aria-hidden="true" />
                    {{ trans('All baskets') }}
                </Link>
            </div>
        </div>
        <div class="pilot-layout-panel">
            <KeyFigures :figures="figures" data-test="basket-balance" />
            <Link
                :href="WalletController.show.url()"
                class="inline-flex min-h-11 items-center text-sm underline"
                data-test="wallet-link"
                :data-visual-page-focus-last="
                    basket.can.markCollected ? undefined : ''
                "
            >
                {{ trans('View household Wallet statement') }}
            </Link>
        </div>
        <SectionCard
            v-if="basket.weekly"
            class="pilot-layout-panel"
            :title="trans('Weekly order')"
        >
            <WeeklyLines
                embedded
                :lines="basket.weeklyLines"
                :editable="false"
                :processing="false"
            />
        </SectionCard>
        <SectionCard class="pilot-layout-panel" :title="trans('Stock')">
            <StockLines
                embedded
                :lines="basket.stockLines"
                :options="[]"
                :editable="false"
                :processing="false"
                :empty-message="
                    trans('No stock has been added to this basket.')
                "
            />
        </SectionCard>
        <SectionCard class="pilot-layout-panel" :title="trans('Returns')">
            <ReturnLines
                embedded
                :lines="basket.returnLines"
                :options="[]"
                :editable="false"
                :processing="false"
                :empty-message="
                    trans('No returns have been added to this basket.')
                "
            />
        </SectionCard>
        <AmountAdjustments
            v-if="basket.settled"
            :original-cents="basket.totalCents"
            :effective-cents="basket.effectiveTotalCents"
            :adjustments="basket.adjustments"
            :stock-lines="basket.stockLines"
            :editable="false"
        />
        <BasketCollectionHistory
            v-if="basket.settled"
            :collected="basket.collected"
            :events="basket.collectionEvents ?? []"
            :editable="false"
        />
        <div
            v-if="basket.can.markCollected"
            class="pilot-layout-panel items-start"
            data-test="pending-collection"
        >
            <p>{{ trans('Validated and pending physical collection.') }}</p>
            <Button
                type="button"
                class="min-h-11"
                :disabled="processing"
                data-test="collect-basket"
                data-visual-page-focus-last
                @click="collect"
            >
                {{ trans('Mark collected') }}
            </Button>
            <InputError :message="errors.domain" data-test="domain-error" />
        </div>
        <p
            v-else
            class="pilot-layout-notice"
            :data-test="notices[basket.status]?.test"
        >
            {{ notices[basket.status]?.text }}
        </p>
    </div>
</template>
