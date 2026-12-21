<script setup lang="ts">
import { Form } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { ref } from 'vue';
import AccountHouseholdController from '@/actions/App/Http/Controllers/Manage/AccountHouseholdController';
import FormSelect from '@/components/FormSelect.vue';
import type { FormSelectOption } from '@/components/FormSelect.vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

defineProps<{
    open: boolean;
    member: { accountId: string; name: string };
    households: FormSelectOption[];
}>();

const emit = defineEmits<{
    'update:open': [value: boolean];
    closeAutoFocus: [event: Event];
}>();

// While the request runs the dialog stays: a refusal still has its place to show, and a moved row's
// focus fallback (D30) runs only after the request has ended.
const running = ref(false);
const requestOpen = (value: boolean) => {
    if (!value && running.value) return;
    emit('update:open', value);
};
</script>

<template>
    <Dialog :open="open" @update:open="requestOpen">
        <!-- The title and the select already say who moves and where; there is nothing left to describe. -->
        <DialogContent
            class="pilot-touch-dialog"
            :aria-describedby="undefined"
            @close-auto-focus="emit('closeAutoFocus', $event)"
        >
            <DialogHeader>
                <DialogTitle>
                    {{ trans('Move :name to', { name: member.name }) }}
                </DialogTitle>
            </DialogHeader>
            <Form
                v-bind="
                    AccountHouseholdController.update.form(member.accountId)
                "
                class="flex flex-wrap items-center gap-2"
                v-slot="{ errors, processing }"
                @start="running = true"
                @finish="running = false"
                @success="emit('update:open', false)"
            >
                <FormSelect
                    name="household_id"
                    :aria-invalid="errors.household_id ? true : undefined"
                    :aria-describedby="
                        errors.household_id
                            ? `household-error-${member.accountId}`
                            : undefined
                    "
                    required
                    :options="households"
                    :default-value="households[0]?.value"
                    class="w-full"
                    :aria-label="trans('Move :name to', { name: member.name })"
                />
                <Button
                    type="submit"
                    variant="outline"
                    class="min-h-11"
                    :disabled="processing"
                >
                    {{ trans('Move') }}
                </Button>
                <InputError
                    :id="`household-error-${member.accountId}`"
                    role="alert"
                    :message="errors.household_id || errors.domain"
                />
            </Form>
        </DialogContent>
    </Dialog>
</template>
