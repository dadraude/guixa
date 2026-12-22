<script setup lang="ts">
import { Form } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { ref } from 'vue';
import InvitationController from '@/actions/App/Http/Controllers/Manage/InvitationController';
import FormInput from '@/components/FormInput.vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

defineProps<{
    open: boolean;
    member: { accountId: string; name: string; email: string };
}>();

const emit = defineEmits<{
    'update:open': [value: boolean];
    closeAutoFocus: [event: Event];
}>();

// While the request runs the dialog stays: a refusal still has its place to show.
const running = ref(false);
const requestOpen = (value: boolean) => {
    if (!value && running.value) return;
    emit('update:open', value);
};
</script>

<template>
    <Dialog :open="open" @update:open="requestOpen">
        <DialogContent
            class="pilot-touch-dialog"
            @close-auto-focus="emit('closeAutoFocus', $event)"
        >
            <DialogHeader>
                <DialogTitle>{{ trans('Change email') }}</DialogTitle>
                <DialogDescription>
                    {{ member.name }} · {{ member.email }}
                </DialogDescription>
            </DialogHeader>
            <Form
                v-bind="InvitationController.changeEmail.form(member.accountId)"
                class="manager-form-row w-full"
                v-slot="{ errors, processing }"
                @start="running = true"
                @finish="running = false"
                @success="emit('update:open', false)"
            >
                <FormInput
                    :id="`new-email-${member.accountId}`"
                    :label="trans('New email')"
                    name="email"
                    type="email"
                    required
                    :error="errors.email"
                />
                <Button
                    type="submit"
                    variant="outline"
                    class="min-h-11"
                    :disabled="processing"
                >
                    {{ trans('Change email') }}
                </Button>
                <InputError
                    v-if="errors.domain"
                    class="col-span-full"
                    role="alert"
                    :message="errors.domain"
                />
            </Form>
        </DialogContent>
    </Dialog>
</template>
