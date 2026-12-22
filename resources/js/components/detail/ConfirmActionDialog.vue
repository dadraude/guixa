<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

const props = defineProps<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    processing?: boolean;
    // The element that was activated; focus returns here on close (D30).
    returnFocusTo?: HTMLElement | null;
    // Used when the opener is gone, e.g. the confirmed action removed its row.
    fallbackFocus?: () => HTMLElement | null;
}>();

const emit = defineEmits<{
    'update:open': [value: boolean];
    confirm: [];
}>();

// The opener when it is still on the page; otherwise the fallback, which is not a control, so it has to be
// made focusable. Never touch the opener: a native button must keep its place in the Tab order.
const resolveFocusTarget = () => {
    const opener = props.returnFocusTo;
    if (opener?.isConnected) return opener;

    const fallback = props.fallbackFocus?.() ?? null;
    if (fallback && !fallback.hasAttribute('tabindex')) fallback.tabIndex = -1;

    return fallback;
};

const returnFocus = (event: Event) => {
    event.preventDefault();
    resolveFocusTarget()?.focus();
};

// While the request is in flight the dialog stays: the opener is disabled, so closing now would drop focus on
// the body. The page closes it when the request finishes, whether it succeeded or failed.
const requestOpen = (value: boolean) => {
    if (!value && props.processing) return;
    emit('update:open', value);
};
</script>

<template>
    <Dialog :open="open" @update:open="requestOpen">
        <DialogContent
            class="detail-confirm-dialog"
            data-test="confirm-dialog"
            @close-auto-focus="returnFocus"
        >
            <DialogHeader>
                <DialogTitle>{{ title }}</DialogTitle>
                <DialogDescription>{{ description }}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
                <Button
                    type="button"
                    variant="outline"
                    class="min-h-11"
                    :disabled="processing"
                    data-test="confirm-cancel"
                    @click="requestOpen(false)"
                >
                    {{ trans('Cancel') }}
                </Button>
                <Button
                    type="button"
                    variant="destructive"
                    class="min-h-11"
                    :disabled="processing"
                    data-test="confirm-action"
                    @click="emit('confirm')"
                >
                    {{ confirmLabel }}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
</template>
