<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { useTemplateRef } from 'vue';
import CycleProductPicker from '@/components/manager/CycleProductPicker.vue';

type Producer = App.Http.CycleOpeningRow['producers'][number];

defineProps<{
    producer: Producer;
    isSelected: (productId: string) => boolean;
}>();
const emit = defineEmits<{ toggle: [productId: string, selected: boolean] }>();
const heading = useTemplateRef('heading');
defineExpose({ focusHeading: () => heading.value?.focus() });
</script>

<template>
    <section class="space-y-2" aria-labelledby="cycle-producer-title">
        <h3
            id="cycle-producer-title"
            ref="heading"
            tabindex="-1"
            class="font-semibold wrap-anywhere outline-none"
        >
            {{ producer.name }}
        </h3>
        <p
            v-if="producer.products.length === 0"
            class="text-sm text-muted-foreground"
        >
            {{ trans('This producer has no weekly products.') }}
        </p>
        <CycleProductPicker
            :products="producer.products"
            :is-selected="isSelected"
            @toggle="
                (productId, selected) => emit('toggle', productId, selected)
            "
        />
    </section>
</template>
