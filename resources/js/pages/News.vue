<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';
import Heading from '@/components/Heading.vue';
import { formatPickupDate } from '@/lib/locale';
import { newsBlocks } from '@/lib/newsBlocks';
import { news } from '@/routes';

defineOptions({
    layout: { breadcrumbs: [{ title: 'News', href: news() }] },
});

const props = defineProps<{ releases: App.Http.ReleaseNewsRow[] }>();

const entries = computed(() =>
    props.releases.map((release) => ({
        ...release,
        blocks: newsBlocks(release.text),
    })),
);
</script>

<template>
    <Head :title="trans('News')" />

    <div class="pilot-layout-page">
        <Heading
            :title="trans('News')"
            :description="trans('What each Guixa release brought.')"
        />

        <p v-if="entries.length === 0" class="pilot-layout-notice">
            {{ trans('There is no news yet.') }}
        </p>

        <article
            v-for="entry in entries"
            :key="entry.version"
            class="pilot-layout-panel wrap-anywhere"
        >
            <header>
                <h2 class="pilot-heading text-lg font-medium">
                    {{ entry.version }}
                </h2>
                <time
                    v-if="entry.date"
                    :datetime="entry.date"
                    class="text-sm text-muted-foreground"
                >
                    {{ formatPickupDate(entry.date) }}
                </time>
            </header>
            <template v-for="(block, index) in entry.blocks" :key="index">
                <ul
                    v-if="block.type === 'list'"
                    class="max-w-prose list-disc space-y-1 pl-6"
                >
                    <li v-for="(item, row) in block.items" :key="row">
                        {{ item }}
                    </li>
                </ul>
                <p v-else class="max-w-prose">{{ block.text }}</p>
            </template>
        </article>
    </div>
</template>
