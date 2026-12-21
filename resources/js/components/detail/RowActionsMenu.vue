<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Ellipsis } from '@lucide/vue';
import { nextTick, ref } from 'vue';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type RowAction = {
    key: string;
    label: string;
    destructive?: boolean;
};

defineProps<{
    // The row's item, so the trigger's accessible name says which row it belongs to (R36).
    name: string;
    items: RowAction[];
    disabled?: boolean;
}>();

const emit = defineEmits<{
    select: [key: string, trigger: HTMLElement | null];
}>();

const trigger = ref<{ $el: HTMLElement } | null>(null);

// D32: the menu is modal. The choice is handed over only once the menu has reported it is closed, so a
// dialog opened by the parent starts from a clean body (no pointer-events lock) and takes its focus back
// to the trigger.
let chosen: string | null = null;
const choose = (key: string) => {
    chosen = key;
};
const handOver = async (open: boolean) => {
    if (open || chosen === null) return;
    const key = chosen;
    chosen = null;
    await nextTick();
    emit('select', key, trigger.value?.$el ?? null);
};
</script>

<template>
    <DropdownMenu v-if="items.length > 0" @update:open="handOver">
        <DropdownMenuTrigger as-child>
            <Button
                ref="trigger"
                type="button"
                variant="outline"
                class="min-h-11 min-w-11"
                :disabled="disabled"
                :aria-label="trans('More actions for :name', { name })"
                data-test="row-actions"
            >
                <Ellipsis aria-hidden="true" />
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="detail-menu">
            <DropdownMenuItem
                v-for="item in items"
                :key="item.key"
                :variant="item.destructive ? 'destructive' : 'default'"
                :data-test="`row-action-${item.key}`"
                @select="choose(item.key)"
            >
                {{ item.label }}
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
</template>
