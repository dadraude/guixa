<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import AvailabilityRow from '@/components/AvailabilityRow.vue';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { useProductStatusChanges } from '@/composables/useProductStatusChanges';
import { formatPickupDate } from '@/lib/locale';

defineProps<{
    producerId: string;
    cycle: {
        cycleId: string;
        pickupDate: string;
        canChange: boolean;
        products: { productId: string; name: string; available: boolean }[];
    };
}>();

// Owned outside DialogContent, which unmounts on close, so late answers still reach their row.
const changes = useProductStatusChanges();
</script>

<template>
    <Dialog>
        <DialogTrigger as-child>
            <Button variant="outline" data-test="open-availability">
                {{ trans('Available') }}
            </Button>
        </DialogTrigger>
        <DialogContent
            class="signed-in-form max-h-[calc(100dvh-2rem)] overflow-y-auto"
        >
            <DialogHeader>
                <DialogTitle>
                    {{
                        trans('Pickup :date', {
                            date: formatPickupDate(cycle.pickupDate),
                        })
                    }}
                </DialogTitle>
                <DialogDescription>
                    Cada canvi es desa a l’instant.
                </DialogDescription>
            </DialogHeader>
            <ul class="pilot-layout-panel pilot-cycle-products divide-y">
                <AvailabilityRow
                    v-for="product in cycle.products"
                    :key="product.productId"
                    :producer-id="producerId"
                    :cycle="cycle"
                    :product="product"
                    :changes="changes"
                />
            </ul>
        </DialogContent>
    </Dialog>
</template>
