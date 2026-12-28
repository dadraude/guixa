<script setup lang="ts">
import { Form } from '@inertiajs/vue3';
import { Pencil } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { nextTick, ref } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import HouseholdController from '@/actions/App/Http/Controllers/Manage/HouseholdController';
import FormInput from '@/components/FormInput.vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

const props = defineProps<{
    household: Pick<App.Http.HouseholdRow, 'id' | 'name'>;
}>();

const editing = ref(false);
const root = ref<HTMLElement | null>(null);
const pencil = ref<ComponentPublicInstance | null>(null);

// Waits for the field to render, on opening and again once a refusal has marked it invalid.
const focusField = async () => {
    await nextTick();
    root.value?.querySelector('input')?.focus();
};

const open = async () => {
    editing.value = true;
    await focusField();
};

// The field is gone after leaving, so focus goes back to the control that opened it.
const leave = async () => {
    editing.value = false;
    await nextTick();
    (pencil.value?.$el as HTMLElement | undefined)?.focus();
};
</script>

<template>
    <div ref="root" class="household-rename">
        <Form
            v-if="editing"
            v-bind="HouseholdController.update.form(props.household.id)"
            class="household-rename-form signed-in-form"
            v-slot="{ errors, processing }"
            @success="leave"
            @error="focusField"
            @keydown.esc="leave"
        >
            <FormInput
                id="rename"
                name="name"
                :default-value="props.household.name"
                required
                :label="trans('Name')"
                :error="errors.name"
            />
            <div class="household-rename-actions">
                <Button type="submit" class="min-h-11" :disabled="processing">
                    <Spinner
                        v-if="processing"
                        class="motion-reduce:animate-none"
                    />
                    {{ trans('Rename') }}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    class="min-h-11"
                    @click="leave"
                >
                    {{ trans('Cancel') }}
                </Button>
            </div>
            <InputError
                v-if="errors.domain"
                role="alert"
                :message="errors.domain"
            />
        </Form>
        <Button
            v-else
            ref="pencil"
            type="button"
            variant="ghost"
            size="icon"
            class="min-h-11 min-w-11"
            data-test="rename-household"
            :aria-label="
                trans('Rename :household', { household: props.household.name })
            "
            @click="open"
        >
            <Pencil aria-hidden="true" />
        </Button>
    </div>
</template>
