<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';

export type KeyFigure = {
    key: string;
    label: string;
    value: string | number | null | undefined;
    href?: string;
    attention?: string;
};

// R33 caps the strip at three; a page that has more must choose which three matter.
const MAX_FIGURES = 3;

const props = defineProps<{ figures: KeyFigure[] }>();

const shown = computed(() =>
    props.figures
        .filter((figure) => figure.value !== null && figure.value !== undefined)
        .slice(0, MAX_FIGURES),
);
</script>

<template>
    <section
        v-if="shown.length > 0"
        class="detail-figures"
        :aria-label="trans('Key figures')"
    >
        <dl class="detail-figures-list">
            <div
                v-for="figure in shown"
                :key="figure.key"
                class="detail-figure"
                :data-test="`figure-${figure.key}`"
            >
                <dt>{{ figure.label }}</dt>
                <dd class="detail-figure-value pilot-amount">
                    <!-- A9: components never import Inertia, so a page that wants client-side navigation fills `link`. -->
                    <slot v-if="figure.href" name="link" :figure="figure">
                        <a :href="figure.href">{{ figure.value }}</a>
                    </slot>
                    <template v-else>{{ figure.value }}</template>
                </dd>
                <dd v-if="figure.attention" class="detail-figure-attention">
                    {{ figure.attention }}
                </dd>
            </div>
        </dl>
    </section>
</template>
