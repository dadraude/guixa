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

const focusTarget = () => {
    const opener = props.returnFocusTo;
    if (opener?.isConnected) return opener;
    const fallback = props.fallbackFocus?.() ?? null;
    if (!fallback) return null;
    if (!fallback.hasAttribute('tabindex')) fallback.tabIndex = -1;
    return fallback;
};

const returnFocus = (event: Event) => {
    event.preventDefault();
    focusTarget()?.focus();
};
</script>

<template>
    <Dialog :open="open" @update:open="emit('update:open', $event)">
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
                    data-test="confirm-cancel"
                    @click="emit('update:open', false)"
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
