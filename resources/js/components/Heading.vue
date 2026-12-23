<script setup lang="ts">
type Props = {
    title: string;
    description?: string;
    variant?: 'default' | 'small';
    as?: 'h1' | 'h2' | 'div';
};

withDefaults(defineProps<Props>(), {
    variant: 'default',
});
</script>

<template>
    <header
        :class="variant === 'small' ? '' : 'grid min-w-0 gap-2 wrap-anywhere'"
    >
        <component
            :is="as ?? (variant === 'small' ? 'h2' : 'h1')"
            class="pilot-heading"
            :class="
                variant === 'small'
                    ? 'mb-1 text-base font-semibold wrap-anywhere'
                    : 'text-2xl font-extrabold tracking-tight'
            "
        >
            {{ title }}
        </component>
        <p v-if="description" class="max-w-prose text-sm text-muted-foreground">
            {{ description }}
        </p>
    </header>
</template>
