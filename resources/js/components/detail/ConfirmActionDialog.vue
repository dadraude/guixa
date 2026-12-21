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

// The opener when it is still on the page; otherwise the fallback, which has to be able to take focus.
const resolveFocusTarget = () => {
    const opener = props.returnFocusTo;
    if (opener?.isConnected) return opener;

    return props.fallbackFocus?.() ?? null;
};

const makeFocusable = (element: HTMLElement) => {
    if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
};

const returnFocus = (event: Event) => {
    event.preventDefault();
    const target = resolveFocusTarget();
    if (!target) return;
    makeFocusable(target);
    target.focus();
};

// While the request is in flight the dialog stays: the opener is disabled, so a close now would drop focus on
// the body, and a failed request should leave the user where they confirmed.
const requestOpen = (value: boolean) => {
    if (!value && props.processing) return;
    emit('update:open', value);
};
</script>

<template>
    <Dialog :open="open" @update:open="requestOpen">
        <DialogContent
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
