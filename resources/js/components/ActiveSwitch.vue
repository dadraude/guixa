<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';

const props = defineProps<{
    id: string;
    active: boolean;
    name: string;
    processing?: boolean;
    /** For binary states other than activation; all three default to the activation wording. */
    stateLabel?: string;
    accessibleName?: string;
    testId?: string;
}>();

function submitChange(event: Event) {
    const input = event.target as HTMLInputElement;
    input.checked = props.active;
    input.form?.requestSubmit();
}
</script>

<template>
    <label class="pilot-status-switch">
        <input
            type="checkbox"
            :checked="active"
            :disabled="processing"
            :aria-label="
                accessibleName ??
                `${trans(active ? trans('Deactivate') : trans('Reactivate'))}: ${name}`
            "
            :data-test="
                testId ?? `${active ? 'deactivate' : 'reactivate'}-${id}`
            "
            @change="submitChange"
        />
        <span>{{
            stateLabel ?? trans(active ? trans('Active') : trans('Deactivated'))
        }}</span>
    </label>
</template>
