<script setup lang="ts">
import { computed } from 'vue';
import InputError from '@/components/InputError.vue';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

defineOptions({ inheritAttrs: false });

const props = defineProps<{
    id: string;
    label: string;
    error?: string;
    describedBy?: string;
}>();

const errorId = computed(() => props.id + '-error');
const descriptionIds = computed(
    () =>
        [props.describedBy, props.error && errorId.value]
            .filter(Boolean)
            .join(' ') || undefined,
);
</script>

<template>
    <div class="form-field grid min-w-0 gap-2">
        <Label :for="id">{{ label }}</Label>
        <Input
            v-bind="$attrs"
            :id="id"
            :aria-invalid="error ? true : undefined"
            :aria-describedby="descriptionIds"
        />
        <div v-if="error || $slots.default" class="grid gap-2 empty:hidden">
            <InputError
                v-if="error"
                :id="errorId"
                role="alert"
                :message="error"
            />
            <slot />
        </div>
    </div>
</template>
