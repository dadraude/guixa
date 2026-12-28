<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { trans } from 'laravel-vue-i18n';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import InputError from '@/components/InputError.vue';
import { formatQuantity } from '@/lib/locale';

const props = defineProps<{
    product: App.Http.ReceptionProductRow;
    processing: boolean;
    /** Disabled without progress: another save must end before this total can be sent. */
    blocked?: boolean;
    /** This was the last total sent from the page. */
    restoresFocus?: boolean;
    /** Another visit took over: the receiver is busy elsewhere. */
    interrupted?: boolean;
    error?: string;
}>();

const emit = defineEmits<{
    save: [received: string, overwriteManual: boolean];
}>();

const received = ref(props.product.received);
const warning = ref(false);

watch(
    () => props.product.received,
    (value) => (received.value = value),
);

const form = ref<HTMLFormElement>();
const errorId = computed(
    () => 'received-' + props.product.productId + '-error',
);

// The disabled button drops focus to the body; take it back unless the receiver has moved on,
// or is still in the field after sending with Enter.
watch(
    () => props.processing,
    async (processing) => {
        if (processing || props.interrupted) return;
        await nextTick();
        if (!props.error && !props.restoresFocus) return;
        const active = document.activeElement;
        const button = form.value?.querySelector('button');
        if (active !== document.body && active !== button) return;
        form.value
            ?.querySelector<HTMLElement>(props.error ? 'input' : 'button')
            ?.focus({ preventScroll: true });
    },
);

const manualHouseholds = computed(() =>
    props.product.allocations
        .filter((allocation) => allocation.byHand)
        .map((allocation) => allocation.householdName)
        .join(', '),
);

// Cancelling or closing the warning changes nothing, so the box shows the stored total again (S31).
const onOpenChange = (open: boolean) => {
    warning.value = open;

    if (!open) {
        received.value = props.product.received;
    }
};

const save = (overwriteManual: boolean) => {
    warning.value = false;
    emit('save', received.value, overwriteManual);
};

const submit = () => {
    if (props.product.hasManualAllocations) {
        warning.value = true;
        return;
    }
    save(false);
};

const confirm = () => save(true);
</script>

<template>
    <form
        ref="form"
        class="signed-in-form flex flex-wrap items-end gap-2.5"
        :data-test="`received-form-${product.productId}`"
        :aria-busy="processing"
        @submit.prevent="submit"
    >
        <div class="form-field grid max-w-full min-w-0 grid-cols-1">
            <Label :for="`received-${product.productId}`">
                {{ trans('Received (:unit)', { unit: product.unit }) }}
            </Label>
            <Input
                :id="`received-${product.productId}`"
                v-model="received"
                inputmode="decimal"
                class="h-auto min-h-11 w-[6.875rem] max-w-full text-right tabular-nums"
                :aria-invalid="error ? 'true' : undefined"
                :aria-describedby="error ? errorId : undefined"
            />
        </div>
        <Button
            type="submit"
            size="sm"
            class="h-auto min-h-11 max-w-full whitespace-normal"
            :disabled="processing || blocked"
            :data-test="`save-received-${product.productId}`"
        >
            <Spinner v-if="processing" class="motion-reduce:animate-none" />
            {{ trans('Set received total') }}
        </Button>
        <InputError
            :id="errorId"
            class="w-full"
            role="alert"
            :message="error"
        />
    </form>

    <Dialog :open="warning" @update:open="onOpenChange">
        <DialogContent class="signed-in-form" :show-close-button="false">
            <DialogHeader class="space-y-3">
                <DialogTitle>{{
                    trans('Replace the manual allocations?')
                }}</DialogTitle>
                <DialogDescription>
                    {{
                        trans(
                            'The allocations of :households for :product were set by hand. Setting the received total to :received re-allocates everything from the ordered quantities and those manual allocations will be lost.',
                            {
                                households: manualHouseholds,
                                product: product.name,
                                received: formatQuantity(received),
                            },
                        )
                    }}
                </DialogDescription>
            </DialogHeader>
            <DialogFooter class="gap-2">
                <DialogClose as-child>
                    <Button
                        variant="secondary"
                        class="h-auto whitespace-normal"
                        :data-test="`cancel-overwrite-${product.productId}`"
                    >
                        {{ trans('Cancel') }}
                    </Button>
                </DialogClose>
                <Button
                    variant="destructive"
                    class="h-auto whitespace-normal"
                    :disabled="processing || blocked"
                    :data-test="`confirm-overwrite-${product.productId}`"
                    @click="confirm"
                >
                    {{ trans('Replace them') }}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>
