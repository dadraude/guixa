<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ title: string; count?: number }>();

const headingId = useId();
</script>

<template>
    <section class="detail-section" :aria-labelledby="headingId">
        <div class="detail-section-heading">
            <h2 :id="headingId" class="detail-section-title">
                {{ title }}
                <span v-if="count !== undefined" class="detail-section-count">
                    ({{ count }})
                </span>
            </h2>
            <slot name="meta" />
            <div v-if="$slots.action" class="detail-section-action">
                <slot name="action" />
            </div>
        </div>
        <slot />
    </section>
</template>
