<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { Form, Head } from '@inertiajs/vue3';
import CutoffController from '@/actions/App/Http/Controllers/Producer/CutoffController';
import Heading from '@/components/Heading.vue';
import FormInput from '@/components/FormInput.vue';
import { Button } from '@/components/ui/button';

defineOptions({
    layout: {
        breadcrumbs: [
            { title: 'Default cutoff', href: CutoffController.show() },
        ],
    },
});

defineProps<{
    cutoff: App.Http.CutoffRuleRow;
}>();
</script>

<template>
    <Head :title="trans('Default cutoff')" />

    <div class="pilot-layout-page pilot-t44-page">
        <Heading
            :title="trans('Default cutoff')"
            :description="
                trans(
                    'Orders for your products close this long before each pickup. A change only affects cycles where you start participating afterwards.',
                )
            "
        />

        <Form
            v-bind="CutoffController.update.form()"
            class="pilot-layout-panel pilot-editor"
            v-slot="{ errors, processing }"
        >
            <FormInput
                id="days_before"
                name="days_before"
                type="number"
                min="1"
                max="6"
                :label="trans('Days before pickup (1 to 6)')"
                :default-value="cutoff.daysBefore"
                :error="errors.days_before"
                required
            />
            <FormInput
                id="time"
                name="time"
                type="time"
                :label="trans('Time')"
                :default-value="cutoff.time"
                :error="errors.time || errors.domain"
                required
            />
            <Button
                type="submit"
                :disabled="processing"
                data-test="save-cutoff"
            >
                {{ trans('Save') }}
            </Button>
        </Form>
    </div>
</template>
