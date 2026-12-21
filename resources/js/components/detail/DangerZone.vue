<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { useId } from 'vue';

const headingId = useId();
</script>

<template>
    <section
        class="detail-danger-zone"
        :aria-labelledby="headingId"
        data-test="danger-zone"
    >
        <h2 :id="headingId" class="detail-danger-zone-title">
            {{ trans('Danger zone') }}
        </h2>
        <slot />
    </section>
</template>
