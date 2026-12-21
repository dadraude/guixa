<script setup lang="ts">
import { Head, Link, router, usePage } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { computed, ref, useId, useTemplateRef } from 'vue';
import BasketCollectionController from '@/actions/App/Http/Controllers/Finance/BasketCollectionController';
import BasketCollectionCorrectionController from '@/actions/App/Http/Controllers/Finance/BasketCollectionCorrectionController';
import BasketCorrectionController from '@/actions/App/Http/Controllers/Finance/BasketCorrectionController';
import BasketController from '@/actions/App/Http/Controllers/Finance/BasketController';
import BasketStockController from '@/actions/App/Http/Controllers/Finance/BasketStockController';
import BasketWeeklyLineController from '@/actions/App/Http/Controllers/Finance/BasketWeeklyLineController';
import BasketReturnController from '@/actions/App/Http/Controllers/Finance/BasketReturnController';
import BasketValidationController from '@/actions/App/Http/Controllers/Finance/BasketValidationController';
import HouseholdWalletController from '@/actions/App/Http/Controllers/Finance/HouseholdWalletController';
import WeeklyLines from '@/components/baskets/WeeklyLines.vue';
import AmountAdjustments from '@/components/baskets/AmountAdjustments.vue';
import BasketCollectionHistory from '@/components/baskets/BasketCollectionHistory.vue';
import InputError from '@/components/InputError.vue';
import StockLines from '@/components/pickup/StockLines.vue';
import ReturnLines from '@/components/pickup/ReturnLines.vue';
import { euros } from '@/components/pickup/euros';
import { formatQuantity } from '@/lib/locale';
import ConfirmActionDialog from '@/components/detail/ConfirmActionDialog.vue';
import DangerZone from '@/components/detail/DangerZone.vue';
import DetailPageHeader from '@/components/detail/DetailPageHeader.vue';
import KeyFigures from '@/components/detail/KeyFigures.vue';
import type { KeyFigure } from '@/components/detail/KeyFigures.vue';
import SectionCard from '@/components/detail/SectionCard.vue';
import { Button } from '@/components/ui/button';
import { useConfirmedAction } from '@/composables/useConfirmedAction';

const props = defineProps<{
    basket: App.Http.BasketRow;
    containerBalance: number;
    stockProducts: App.Http.StockLevelRow[];
    returnItems: App.Http.ReturnItemRow[];
}>();
const page = usePage();
const errors = computed(() => page.props.errors as Record<string, string>);
const processing = ref(false);
const stockCard = useTemplateRef<InstanceType<typeof SectionCard>>('stockCard');
const returnCard =
    useTemplateRef<InstanceType<typeof SectionCard>>('returnCard');
const adjustmentPanel = useTemplateRef('adjustmentPanel');
const collectionPanel = useTemplateRef('collectionPanel');
const options = {
    preserveScroll: true,
    onStart: () => (processing.value = true),
    onFinish: () => (processing.value = false),
};
const addStock = (stockProductId: string, quantity: string) =>
    router.post(
        BasketStockController.store.url({ basket: props.basket.id }),
        { stock_product_id: stockProductId, stock_quantity: quantity },
        options,
    );
const removeStock = (stockProductId: string) =>
    router.delete(
        BasketStockController.destroy.url({
            basket: props.basket.id,
            stockProduct: stockProductId,
        }),
        options,
    );
const addReturn = (returnItemId: string, quantity: string) =>
    router.post(
        BasketReturnController.store.url({ basket: props.basket.id }),
        { return_item_id: returnItemId, return_quantity: quantity },
        options,
    );
const removeReturn = (returnItemId: string) =>
    router.delete(
        BasketReturnController.destroy.url({
            basket: props.basket.id,
            returnItem: returnItemId,
        }),
        options,
    );
const saveActual = (productId: string, quantity: string) =>
    router.put(
        BasketWeeklyLineController.update.url({
            basket: props.basket.id,
            product: productId,
        }),
        { quantity },
        options,
    );
const hasContents = computed(
    () =>
        props.basket.weeklyLines.length > 0 ||
        props.basket.stockLines.length > 0 ||
        props.basket.returnLines.length > 0,
);
const validate = () =>
    router.post(
        BasketValidationController.store.url({ basket: props.basket.id }),
        {},
        options,
    );
const collect = () =>
    router.put(
        BasketCollectionController.update.url({ basket: props.basket.id }),
        {},
        options,
    );
const cancel = () =>
    router.post(
        BasketController.cancel.url({ basket: props.basket.id }),
        {},
        options,
    );
const cancelDraft = useConfirmedAction(cancel, processing);
const cancelConsequence = trans(
    'The basket becomes cancelled and can no longer be edited, validated or collected.',
);
const removeConsequence = trans(
    "The line leaves this basket's total; it stays in the basket history.",
);
// A cancelled draft takes its danger zone with it, so focus lands on the page title.
const pageHeading = () => document.querySelector<HTMLElement>('h1');
type Removal = { line: 'stock' | 'return'; id: string; name: string };
const removal = ref<Removal | null>(null);
const removeLine = useConfirmedAction(() => {
    if (!removal.value) return;
    if (removal.value.line === 'stock') removeStock(removal.value.id);
    else removeReturn(removal.value.id);
}, processing);
const askStockRemoval = (id: string, opener?: HTMLElement | null) => {
    const line = props.basket.stockLines.find((l) => l.stockProductId === id);
    removal.value = { line: 'stock', id, name: line?.name ?? '' };
    removeLine.ask(opener);
};
const askReturnRemoval = (id: string, opener?: HTMLElement | null) => {
    const line = props.basket.returnLines.find((l) => l.returnItemId === id);
    removal.value = { line: 'return', id, name: line?.name ?? '' };
    removeLine.ask(opener);
};
const removalCardHeading = () => {
    const card = removal.value?.line === 'return' ? returnCard : stockCard;

    return (
        (card.value?.$el as HTMLElement | undefined)?.querySelector('h2') ??
        null
    );
};
const correct = (
    amountCents: number,
    reason: string,
    correctionId: string,
    returnedGoods: { stock_product_id: string; quantity: string }[],
) =>
    router.post(
        BasketCorrectionController.store.url({ basket: props.basket.id }),
        {
            amount_cents: amountCents,
            reason,
            correction_id: correctionId,
            ...(returnedGoods.length > 0
                ? { returned_goods: returnedGoods }
                : {}),
        },
        { ...options, onSuccess: () => adjustmentPanel.value?.reset() },
    );
const correctCollection = (reason: string, correctionId: string) =>
    router.post(
        BasketCollectionCorrectionController.store.url({
            basket: props.basket.id,
        }),
        { reason, correction_id: correctionId },
        { ...options, onSuccess: () => collectionPanel.value?.reset() },
    );
const notices: Record<string, { test: string; text: string }> = {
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
const statusTones: Record<string, 'success' | 'warning' | 'neutral'> = {
    validated: 'warning',
    collected: 'success',
};
const breadcrumbs = computed(() => [
    { title: trans('Baskets'), href: BasketController.index.url() },
    {
        title: trans('Basket: :name', { name: props.basket.householdName }),
        href: '',
    },
]);
const context = computed(() => {
    if (!props.basket.weekly) return trans('Independent basket');

    return props.basket.late ? trans('Late basket') : trans('Weekly basket');
});
const walletUrl = computed(() =>
    HouseholdWalletController.show.url({ household: props.basket.householdId }),
);
const figures = computed<KeyFigure[]>(() => {
    const projected = props.basket.projectedBalanceCents;

    return [
        {
            key: 'total',
            label: trans('Basket total'),
            value: euros(props.basket.effectiveTotalCents),
        },
        {
            key: 'balance',
            label: trans('Current balance'),
            value: euros(props.basket.balanceCents),
            href: walletUrl.value,
        },
        {
            key: 'projected',
            label: trans('Projected balance'),
            value: projected === null ? null : euros(projected),
            attention:
                projected !== null && projected < 0
                    ? trans('Below zero')
                    : undefined,
        },
    ];
});
const validateHintId = useId();
const statusLabels: Record<string, string> = {
    draft: trans('Draft'),
    nothing_to_collect: trans('Nothing to collect'),
    reversed: trans('Goods fully reversed'),
    validated: trans('Pending collection'),
    collected: trans('Collected'),
    cancelled: trans('Cancelled'),
};
</script>

<template>
    <Head :title="trans('Basket: :name', { name: basket.householdName })" />
    <div class="pilot-page pilot-layout-page pilot-manager-page detail-page">
        <DetailPageHeader
            :breadcrumbs="breadcrumbs"
            :title="trans('Basket: :name', { name: basket.householdName })"
            :status="{
                label: statusLabels[basket.status] ?? basket.status,
                tone: statusTones[basket.status] ?? 'neutral',
                test: `basket-status-${basket.status}`,
            }"
            :context="context"
        >
            <template v-if="basket.can.validate" #primary>
                <div class="detail-primary" data-test="draft-actions">
                    <Button
                        type="button"
                        class="min-h-11"
                        :disabled="processing || !hasContents"
                        :aria-describedby="
                            hasContents ? undefined : validateHintId
                        "
                        data-test="validate-basket"
                        @click="validate"
                    >
                        {{ trans('Validate basket') }}
                    </Button>
                    <p
                        v-if="!hasContents"
                        :id="validateHintId"
                        class="text-sm text-muted-foreground"
                        data-test="validate-hint"
                    >
                        {{ trans('Add contents to validate') }}
                    </p>
                </div>
            </template>
            <template v-else-if="basket.can.markCollected" #primary>
                <div class="detail-primary" data-test="pending-collection">
                    <Button
                        type="button"
                        class="min-h-11"
                        :disabled="processing"
                        data-test="collect-basket"
                        @click="collect"
                    >
                        {{ trans('Mark collected') }}
                    </Button>
                    <p class="text-sm text-muted-foreground">
                        {{
                            trans('Validated and pending physical collection.')
                        }}
                    </p>
                </div>
            </template>
        </DetailPageHeader>

        <InputError :message="errors.domain" data-test="domain-error" />
        <p
            v-if="notices[basket.status]"
            class="text-sm text-muted-foreground"
            :data-test="notices[basket.status].test"
        >
            {{ notices[basket.status].text }}
        </p>

        <KeyFigures :figures="figures">
            <template #link="{ figure }">
                <Link :href="figure.href!" data-test="wallet-link">{{
                    figure.value
                }}</Link>
            </template>
        </KeyFigures>

        <SectionCard v-if="basket.weekly" :title="trans('Weekly order')">
            <WeeklyLines
                embedded
                :lines="basket.weeklyLines"
                :editable="basket.can.edit"
                :processing="processing"
                @save="saveActual"
            />
        </SectionCard>

        <SectionCard
            :title="trans('Stock')"
            ref="stockCard"
            data-test="stock-card"
        >
            <StockLines
                embedded
                row-menu
                :lines="basket.stockLines"
                :options="stockProducts"
                :editable="basket.can.edit"
                :processing="processing"
                :errors="errors"
                :empty-message="
                    trans('No stock has been added to this basket.')
                "
                @add="addStock"
                @remove="askStockRemoval"
            />
        </SectionCard>

        <SectionCard
            :title="trans('Returns')"
            ref="returnCard"
            data-test="return-card"
        >
            <ReturnLines
                embedded
                row-menu
                :lines="basket.returnLines"
                :options="returnItems"
                :editable="basket.can.edit"
                :processing="processing"
                :errors="errors"
                :empty-message="
                    trans('No returns have been added to this basket.')
                "
                @add="addReturn"
                @remove="askReturnRemoval"
            />
        </SectionCard>

        <SectionCard :title="trans('Balance')">
            <dl class="text-sm" data-test="container-balance">
                <dt class="text-muted-foreground">
                    {{ trans('Containers to return') }}
                </dt>
                <dd>{{ formatQuantity(String(containerBalance)) }}</dd>
            </dl>
        </SectionCard>

        <SectionCard
            v-if="basket.settled"
            :title="trans('Basket amount corrections')"
        >
            <AmountAdjustments
                embedded
                ref="adjustmentPanel"
                :original-cents="basket.totalCents"
                :effective-cents="basket.effectiveTotalCents"
                :adjustments="basket.adjustments"
                :editable="basket.can.correct"
                :stock-lines="basket.stockLines"
                :processing="processing"
                :errors="errors"
                @submit="correct"
            />
        </SectionCard>

        <SectionCard v-if="basket.settled" :title="trans('Collection history')">
            <BasketCollectionHistory
                embedded
                ref="collectionPanel"
                :collected="basket.collected"
                :events="basket.collectionEvents ?? []"
                :editable="basket.can.correctCollection"
                :processing="processing"
                :errors="errors"
                @submit="correctCollection"
            />
        </SectionCard>

        <DangerZone v-if="basket.can.cancel">
            <p class="text-sm text-muted-foreground">
                {{ cancelConsequence }}
            </p>
            <Button
                type="button"
                variant="destructive"
                class="min-h-11"
                :disabled="processing"
                data-test="cancel-draft"
                @click="cancelDraft.ask($event.currentTarget as HTMLElement)"
            >
                {{ trans('Cancel draft') }}
            </Button>
        </DangerZone>
        <ConfirmActionDialog
            :open="cancelDraft.open.value"
            :title="
                trans('Cancel the draft basket of :name?', {
                    name: basket.householdName,
                })
            "
            :description="cancelConsequence"
            :confirm-label="trans('Cancel draft')"
            :processing="processing"
            :return-focus-to="cancelDraft.opener.value"
            :fallback-focus="pageHeading"
            @update:open="cancelDraft.setOpen"
            @confirm="cancelDraft.confirm"
        />
        <ConfirmActionDialog
            :open="removeLine.open.value"
            :title="trans('Remove :name?', { name: removal?.name ?? '' })"
            :description="removeConsequence"
            :confirm-label="trans('Remove')"
            :processing="processing"
            :return-focus-to="removeLine.opener.value"
            :fallback-focus="removalCardHeading"
            @update:open="removeLine.setOpen"
            @confirm="removeLine.confirm"
        />
    </div>
</template>
