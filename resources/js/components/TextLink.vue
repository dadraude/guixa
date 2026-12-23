<script setup lang="ts">
import type { LinkComponentBaseProps, Method } from '@inertiajs/core';
import { Link } from '@inertiajs/vue3';
import { ArrowLeft } from '@lucide/vue';

type Props = {
    href: LinkComponentBaseProps['href'];
    method?: Method;
    as?: string;
    variant?: 'default' | 'back';
};

defineProps<Props>();
</script>

<template>
    <Link
        :href="href"
        :method="method"
        :as="as"
        :class="
            variant === 'back'
                ? 'pilot-back-link text-sm'
                : 'text-foreground underline decoration-border underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current!'
        "
    >
        <ArrowLeft
            v-if="variant === 'back'"
            class="size-4 shrink-0"
            aria-hidden="true"
        />
        <slot />
    </Link>
</template>
