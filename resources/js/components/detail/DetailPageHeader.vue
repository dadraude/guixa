<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Ellipsis } from '@lucide/vue';
import Breadcrumbs from '@/components/Breadcrumbs.vue';
import StatusIndicator from '@/components/StatusIndicator.vue';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { BreadcrumbItem } from '@/types';

defineProps<{
    breadcrumbs: BreadcrumbItem[];
    title: string;
    status?: {
        label: string;
        tone?: 'success' | 'warning' | 'danger' | 'neutral';
        test?: string;
    };
    context?: string;
}>();
</script>

<template>
    <header class="detail-header">
        <Breadcrumbs :breadcrumbs="breadcrumbs" />
        <div class="detail-header-title">
            <h1 class="pilot-heading detail-header-heading">{{ title }}</h1>
            <!-- Beside the H1, for a page-level control such as the household rename pencil (T57). -->
            <slot name="title-action" />
        </div>
        <StatusIndicator
            v-if="status"
            :label="status.label"
            :tone="status.tone"
            :data-test="status.test"
        />
        <p v-if="context" class="detail-header-context">{{ context }}</p>
        <div v-if="$slots.primary || $slots.more" class="detail-header-actions">
            <!--
                At most one element (R35). The page wraps its control and any reason text in one element; style the
                gap between them with `.detail-primary`.
            -->
            <slot name="primary" />
            <DropdownMenu v-if="$slots.more">
                <DropdownMenuTrigger as-child>
                    <Button variant="outline" data-test="more-actions">
                        <Ellipsis aria-hidden="true" />
                        {{ trans('More') }}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="detail-menu">
                    <!-- DropdownMenuItems; `.detail-menu` sizes them to the 44px target (R6), no per-item class. -->
                    <slot name="more" />
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    </header>
</template>
