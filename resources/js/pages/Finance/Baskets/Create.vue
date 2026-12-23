<script setup lang="ts">
import { Form, Head, Link } from '@inertiajs/vue3';
import { ArrowLeft } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import BasketController from '@/actions/App/Http/Controllers/Finance/BasketController';
import FormSelect from '@/components/FormSelect.vue';
import Heading from '@/components/Heading.vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';

defineProps<{ households: App.Http.BasketHouseholdRow[] }>();
</script>

<template>
    <Head :title="trans('Create basket')" />
    <div class="pilot-page pilot-layout-page pilot-manager-page">
        <div class="pilot-page-header">
            <Heading
                :title="trans('Create basket')"
                :description="trans('Select the household taking stock today.')"
            />
            <Link
                :href="BasketController.index.url()"
                class="pilot-back-link scroll-mt-32 text-sm"
                data-visual-page-focus-first
            >
                <ArrowLeft class="size-4 shrink-0" aria-hidden="true" />
                {{ trans('All baskets') }}
            </Link>
        </div>
        <p
            v-if="households.length === 0"
            class="pilot-layout-notice text-sm text-muted-foreground"
            data-test="no-households"
        >
            {{ trans('There are no active households.') }}
        </p>
        <Form
            v-else
            v-bind="BasketController.store.form()"
            class="manager-form-row"
            v-slot="{ errors, processing }"
        >
            <div class="form-field grid min-w-0 gap-2">
                <label for="basket-household">{{ trans('Household') }}</label>
                <FormSelect
                    id="basket-household"
                    name="household_id"
                    :options="
                        households.map((household) => ({
                            value: household.id,
                            label: household.name,
                        }))
                    "
                    :placeholder="trans('Choose a household')"
                    :aria-invalid="errors.household_id ? true : undefined"
                    :aria-describedby="
                        errors.household_id || errors.domain
                            ? 'basket-household-error'
                            : undefined
                    "
                    required
                    class="w-full"
                    data-test="household-select"
                />
                <InputError
                    v-if="errors.household_id || errors.domain"
                    id="basket-household-error"
                    role="alert"
                    :message="errors.household_id || errors.domain"
                />
            </div>
            <Button
                type="submit"
                class="min-h-11"
                :disabled="processing"
                data-test="create-basket"
                data-visual-page-focus-last
            >
                {{ trans('Create basket') }}
            </Button>
        </Form>
    </div>
</template>
