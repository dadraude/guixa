<script setup lang="ts">
import { Form, Head, Link } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { Plus } from '@lucide/vue';
import { ref, shallowRef } from 'vue';
import ProducerAccountController from '@/actions/App/Http/Controllers/Manage/ProducerAccountController';
import ProducerController from '@/actions/App/Http/Controllers/Manage/ProducerController';
import StockProductController from '@/actions/App/Http/Controllers/Catalogue/StockProductController';
import WeeklyProductController from '@/actions/App/Http/Controllers/Catalogue/WeeklyProductController';
import FormInput from '@/components/FormInput.vue';
import Heading from '@/components/Heading.vue';
import InputError from '@/components/InputError.vue';
import NativeDialog from '@/components/manager/NativeDialog.vue';
import { focusCatalogueSearch } from '@/lib/catalogueFilters';
import ProducerDirectory from '@/pages/Catalogue/Producers/ProducerDirectory.vue';
import { Button } from '@/components/ui/button';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Producers', href: ProducerController.index() }],
    },
});

defineProps<{
    producers: App.Http.ProducerRow[];
}>();

const creating = ref(false);
const directoryKey = ref(0);
const inviting = ref<string | null>(null);
const selected = shallowRef<App.Http.ProducerRow | null>(null);
const trigger = shallowRef<HTMLElement | null>(null);

function confirmStatusChange(
    producer: App.Http.ProducerRow,
    event: MouseEvent,
) {
    trigger.value = event.currentTarget as HTMLElement;
    selected.value = producer;
}

function created() {
    creating.value = false;
    directoryKey.value++;
}

function closeStatusDialog() {
    selected.value = null;
    if (!trigger.value?.isConnected) focusCatalogueSearch();
}

const daysLabel = (days: number) =>
    days === 1 ? trans('1 day') : trans(':count days', { count: String(days) });
</script>

<template>
    <Head :title="trans('Producers')" />

    <div
        class="pilot-page pilot-layout-page pilot-manager-page pilot-title-compact"
    >
        <div class="flex flex-wrap items-center justify-between gap-2">
            <Heading :title="trans('Producers')" class="mb-0" />
            <Button
                v-if="producers.length"
                type="button"
                class="h-auto min-h-11 max-w-full whitespace-normal"
                data-test="open-create-producer"
                aria-controls="create-producer-panel"
                :aria-expanded="creating"
                @click="creating = !creating"
            >
                <Plus v-if="!creating" aria-hidden="true" />
                {{ creating ? trans('Cancel') : trans('New producer') }}
            </Button>
        </div>

        <section
            v-show="creating || !producers.length"
            id="create-producer-panel"
            class="flex flex-col gap-4"
        >
            <h2 class="text-lg font-medium">{{ trans('New producer') }}</h2>

            <Form
                v-bind="ProducerController.store.form()"
                :reset-on-success="['name']"
                @success="created"
                class="manager-form-row [--field-count:3]"
                v-slot="{ errors, processing }"
            >
                <FormInput
                    id="producer-name"
                    name="name"
                    required
                    :label="trans('Name')"
                    :error="errors.name"
                />
                <FormInput
                    id="producer-days"
                    name="cutoff_days_before"
                    type="number"
                    min="1"
                    max="6"
                    default-value="3"
                    required
                    :label="trans('Cutoff: days before pickup')"
                    :error="errors.cutoff_days_before"
                />
                <FormInput
                    id="producer-time"
                    name="cutoff_time"
                    type="time"
                    default-value="20:00"
                    required
                    :label="trans('Cutoff time')"
                    :error="errors.cutoff_time"
                />
                <Button
                    type="submit"
                    :disabled="processing"
                    data-test="create-producer"
                >
                    {{ trans('Create') }}
                </Button>
                <InputError
                    v-if="errors.domain"
                    class="col-span-full"
                    role="alert"
                    :message="errors.domain"
                />
            </Form>
        </section>

        <ProducerDirectory :key="directoryKey" :producers="producers">
            <template #actions="{ producer }">
                <Button
                    as-child
                    variant="outline"
                    class="h-auto min-h-11 max-w-full min-w-0 py-2 text-center whitespace-normal"
                >
                    <Link
                        :href="WeeklyProductController.create(producer.id)"
                        :aria-label="
                            trans('Add a pre-order product for :name', {
                                name: producer.name,
                            })
                        "
                    >
                        <Plus aria-hidden="true" />
                        {{ trans('Pre-order') }}
                    </Link>
                </Button>
                <Button
                    as-child
                    variant="outline"
                    class="h-auto min-h-11 max-w-full min-w-0 py-2 text-center whitespace-normal"
                >
                    <Link
                        :href="StockProductController.create(producer.id)"
                        :aria-label="
                            trans('Add stock product for :name', {
                                name: producer.name,
                            })
                        "
                    >
                        <Plus aria-hidden="true" />
                        {{ trans('Stock') }}
                    </Link>
                </Button>
            </template>
            <template #state="{ producer }">
                <Button
                    type="button"
                    variant="outline"
                    class="h-auto min-h-11 max-w-full py-2 whitespace-normal"
                    :data-test="
                        (producer.active ? 'deactivate-' : 'reactivate-') +
                        producer.id
                    "
                    :aria-label="
                        (producer.active
                            ? trans('Deactivate')
                            : trans('Reactivate')) +
                        ': ' +
                        producer.name
                    "
                    aria-haspopup="dialog"
                    @click="confirmStatusChange(producer, $event)"
                >
                    {{
                        producer.active
                            ? trans('Deactivate')
                            : trans('Reactivate')
                    }}
                </Button>
            </template>
            <template #details="{ producer }">
                <div
                    class="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"
                >
                    <p>
                        {{
                            trans('Cutoff :days before pickup, at :time', {
                                days: daysLabel(producer.cutoffDaysBefore),
                                time: producer.cutoffTime,
                            })
                        }}
                    </p>
                    <p
                        v-if="producer.accountEmail !== null"
                        :data-test="'account-' + producer.id"
                    >
                        {{
                            trans('Account: :email', {
                                email: producer.accountEmail,
                            })
                        }}
                        ({{
                            producer.accountInvitationPending
                                ? trans('invitation pending')
                                : producer.active
                                  ? trans('active')
                                  : trans('producer access suspended')
                        }})
                    </p>
                    <Button
                        v-else
                        type="button"
                        variant="ghost"
                        class="h-auto min-h-11 max-w-full whitespace-normal"
                        :aria-expanded="inviting === producer.id"
                        :aria-controls="
                            inviting === producer.id
                                ? 'invite-panel-' + producer.id
                                : undefined
                        "
                        :data-test="'show-invite-' + producer.id"
                        @click="
                            inviting =
                                inviting === producer.id ? null : producer.id
                        "
                    >
                        {{
                            inviting === producer.id
                                ? trans('Cancel')
                                : trans('Invite account')
                        }}
                    </Button>
                </div>
                <div
                    v-if="
                        producer.accountEmail === null &&
                        inviting === producer.id
                    "
                    :id="'invite-panel-' + producer.id"
                >
                    <p v-if="!producer.active" class="mb-2 text-sm">
                        {{
                            trans(
                                'The account will only get producer access when you reactivate this producer.',
                            )
                        }}
                    </p>
                    <Form
                        v-bind="
                            ProducerAccountController.store.form(producer.id)
                        "
                        :reset-on-success="['name', 'email']"
                        :options="{ preserveScroll: true }"
                        class="manager-form-row [--field-count:2]"
                        v-slot="{ errors, processing }"
                        @success="inviting = null"
                    >
                        <FormInput
                            :id="'account-name-' + producer.id"
                            name="name"
                            required
                            :label="trans('Account name')"
                            :error="errors.name"
                        />
                        <FormInput
                            :id="'account-email-' + producer.id"
                            name="email"
                            type="email"
                            required
                            :label="trans('Account email')"
                            :error="errors.email"
                        />
                        <Button
                            type="submit"
                            variant="outline"
                            size="sm"
                            :disabled="processing"
                            :data-test="'invite-' + producer.id"
                        >
                            {{ trans('Invite account') }}
                        </Button>
                        <InputError
                            v-if="errors.domain"
                            class="col-span-full"
                            role="alert"
                            :message="errors.domain"
                        />
                    </Form>
                </div>
            </template>
        </ProducerDirectory>
        <NativeDialog
            :open="selected !== null"
            :title="
                selected
                    ? selected.active
                        ? trans('Deactivate :name?', { name: selected.name })
                        : trans('Reactivate :name?', { name: selected.name })
                    : ''
            "
            title-id="producer-status-title"
            :return-focus-to="trigger"
            @close="closeStatusDialog"
        >
            <Form
                v-if="selected"
                v-bind="
                    selected.active
                        ? ProducerController.deactivate.form(selected.id)
                        : ProducerController.reactivate.form(selected.id)
                "
                :options="{ preserveScroll: true }"
                class="grid gap-4"
                v-slot="{ processing, errors }"
                @success="selected = null"
            >
                <p v-if="selected.active">
                    {{
                        trans(
                            'The producer will lose producer access and leave cycles where the order has not been sent. Active stock can still be sold at pickup.',
                        )
                    }}
                </p>
                <p v-else>
                    {{
                        trans(
                            'This restores producer access. Add the producer back to any open cycles separately.',
                        )
                    }}
                </p>
                <InputError
                    v-if="errors.domain"
                    :message="errors.domain"
                    role="alert"
                />
                <div class="flex flex-wrap justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        :disabled="processing"
                        class="h-auto min-h-11 max-w-full whitespace-normal"
                        data-test="cancel-producer-status"
                        @click="selected = null"
                    >
                        {{ trans('Cancel') }}
                    </Button>
                    <Button
                        type="submit"
                        :variant="selected.active ? 'destructive' : 'default'"
                        :disabled="processing"
                        class="h-auto min-h-11 max-w-full whitespace-normal"
                        data-test="confirm-producer-status"
                    >
                        {{
                            selected.active
                                ? trans('Confirm deactivation')
                                : trans('Confirm reactivation')
                        }}
                    </Button>
                </div>
            </Form>
        </NativeDialog>
    </div>
</template>
