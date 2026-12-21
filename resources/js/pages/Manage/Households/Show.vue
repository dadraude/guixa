<script setup lang="ts">
import { Form, Head, Link, router } from '@inertiajs/vue3';
import { computed, ref } from 'vue';
import { trans } from 'laravel-vue-i18n';
import SettlementDetails from './SettlementDetails.vue';
import AccountHouseholdController from '@/actions/App/Http/Controllers/Manage/AccountHouseholdController';
import HouseholdController from '@/actions/App/Http/Controllers/Manage/HouseholdController';
import HouseholdMemberController from '@/actions/App/Http/Controllers/Manage/HouseholdMemberController';
import HouseholdWalletController from '@/actions/App/Http/Controllers/Finance/HouseholdWalletController';
import InvitationController from '@/actions/App/Http/Controllers/Manage/InvitationController';
import ConfirmActionDialog from '@/components/detail/ConfirmActionDialog.vue';
import DangerZone from '@/components/detail/DangerZone.vue';
import DetailPageHeader from '@/components/detail/DetailPageHeader.vue';
import KeyFigures from '@/components/detail/KeyFigures.vue';
import type { KeyFigure } from '@/components/detail/KeyFigures.vue';
import PageTabs from '@/components/detail/PageTabs.vue';
import type { PageTab } from '@/components/detail/PageTabs.vue';
import SectionCard from '@/components/detail/SectionCard.vue';
import FormInput from '@/components/FormInput.vue';
import FormSelect from '@/components/FormSelect.vue';
import InputError from '@/components/InputError.vue';
import StatusIndicator from '@/components/StatusIndicator.vue';
import { Button } from '@/components/ui/button';
import { useConfirmedAction } from '@/composables/useConfirmedAction';
import { euros } from '@/components/pickup/euros';

const props = defineProps<{
    household: App.Http.HouseholdRow;
    otherHouseholds: App.Http.HouseholdSummaryRow[];
    deactivationWarning: App.Http.HouseholdSettlementRow;
}>();

defineOptions({
    layout: {
        breadcrumbs: [
            { title: 'Households', href: HouseholdController.index() },
        ],
    },
});

const otherHouseholdOptions = computed(() =>
    props.otherHouseholds.map((household) => ({
        value: household.id,
        label: household.name,
    })),
);

const expiry = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString('ca-ES') : '';

const breadcrumbs = computed(() => [
    { title: trans('Households'), href: HouseholdController.index.url() },
    { title: props.household.name, href: '' },
]);

const invitationFigure = (): KeyFigure => {
    const invited = props.household.members.filter(
        (member) => member.invitationPending,
    );
    const expired = invited.filter((member) => member.invitationExpired).length;

    return {
        key: 'invitations',
        label: trans('Invitations'),
        // R33: the only figure that is left out at zero.
        value:
            invited.length === 0
                ? null
                : trans(':pending pending, :expired expired', {
                      pending: String(invited.length - expired),
                      expired: String(expired),
                  }),
        attention: expired > 0 ? trans('Invitation expired') : undefined,
    };
};

const figures = computed<KeyFigure[]>(() => [
    {
        key: 'balance',
        label: trans('Balance'),
        value: euros(props.deactivationWarning.balanceCents),
    },
    {
        key: 'open-baskets',
        label: trans('Open baskets'),
        value: props.deactivationWarning.openBaskets.length,
    },
    invitationFigure(),
]);

const tabs = computed<PageTab[]>(() => [
    {
        key: 'household',
        label: trans('Household'),
        href: HouseholdController.show.url(props.household.id),
        current: true,
    },
    {
        key: 'wallet',
        label: trans('Wallet'),
        href: HouseholdWalletController.show.url(props.household.id),
    },
]);

const inviteMember = () => {
    const field = document.getElementById('member-name');
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center' });
};

const processing = ref(false);
const deactivation = useConfirmedAction(() => {
    const form = HouseholdController.deactivate.form(props.household.id);

    router.visit(form.action, {
        method: form.method,
        preserveScroll: true,
        // A remount would drop the dialog before it can return focus (D30).
        preserveState: true,
        onStart: () => (processing.value = true),
        onFinish: () => (processing.value = false),
    });
}, processing);
const deactivationConsequence = trans(
    'Deactivating unlinks every member. Orders, pickups and balance stay available to settle.',
);
// A deactivated household takes its danger zone with it, so focus lands on the page title.
const pageHeading = () => document.querySelector<HTMLElement>('h1');
</script>

<template>
    <Head :title="household.name" />

    <div class="pilot-page pilot-layout-page pilot-manager-page detail-page">
        <DetailPageHeader
            :breadcrumbs="breadcrumbs"
            :title="household.name"
            :status="
                household.active
                    ? { label: trans('Active'), tone: 'success' }
                    : { label: trans('Inactive'), tone: 'neutral' }
            "
            :context="
                household.active
                    ? trans('Active household')
                    : trans(
                          'Inactive household: adding a member reactivates it',
                      )
            "
        >
            <template #primary>
                <div class="detail-primary">
                    <Button
                        v-if="household.active"
                        type="button"
                        data-test="invite-member"
                        @click="inviteMember"
                    >
                        {{ trans('Invite member') }}
                    </Button>
                    <Form
                        v-else
                        v-bind="
                            HouseholdController.reactivate.form(household.id)
                        "
                        v-slot="{ processing: reactivating }"
                    >
                        <Button type="submit" :disabled="reactivating">
                            {{ trans('Reactivate household') }}
                        </Button>
                    </Form>
                </div>
            </template>
        </DetailPageHeader>

        <p
            v-if="!household.active"
            class="text-sm text-muted-foreground"
            data-test="reactivation-notice"
        >
            {{
                trans(
                    'Members can be linked to this household again after reactivation.',
                )
            }}
        </p>

        <KeyFigures :figures="figures" />

        <PageTabs :label="trans('Household sections')" :tabs="tabs">
            <template #link="{ tab, attributes }">
                <Link :href="tab.href" v-bind="attributes">{{
                    tab.label
                }}</Link>
            </template>
        </PageTabs>

        <Form
            v-bind="HouseholdController.update.form(household.id)"
            class="manager-form-row"
            v-slot="{ errors, processing }"
        >
            <FormInput
                id="rename"
                name="name"
                :default-value="household.name"
                required
                :label="trans('Name')"
                :error="errors.name"
            />
            <Button type="submit" variant="secondary" :disabled="processing">
                {{ trans('Rename') }}
            </Button>
            <InputError
                v-if="errors.domain"
                class="col-span-full"
                role="alert"
                :message="errors.domain"
            />
        </Form>

        <SectionCard
            :title="trans('Members')"
            :count="household.members.length"
        >
            <p
                v-if="household.members.length === 0"
                class="text-sm text-muted-foreground"
            >
                {{ trans('This household has no members.') }}
            </p>

            <ul v-else class="pilot-list detail-members">
                <li
                    v-for="member in props.household.members"
                    :key="member.accountId"
                    class="flex flex-col gap-4"
                >
                    <div class="flex items-center justify-between gap-2">
                        <span>
                            <span class="font-medium">{{ member.name }}</span>
                            <span class="ml-2 text-sm text-muted-foreground">
                                {{ member.email }}
                            </span>
                        </span>
                        <StatusIndicator
                            :label="
                                member.invitationPending
                                    ? trans('Invitation pending')
                                    : trans('Active')
                            "
                            :tone="
                                member.invitationPending ? 'warning' : 'success'
                            "
                        />
                    </div>

                    <div class="pilot-action-row">
                        <Form
                            v-if="otherHouseholds.length > 0"
                            v-bind="
                                AccountHouseholdController.update.form(
                                    member.accountId,
                                )
                            "
                            class="flex items-center gap-2"
                            v-slot="{ errors, processing }"
                        >
                            <FormSelect
                                name="household_id"
                                :aria-invalid="
                                    errors.household_id ? true : undefined
                                "
                                :aria-describedby="
                                    errors.household_id
                                        ? `household-error-${member.accountId}`
                                        : undefined
                                "
                                required
                                :options="otherHouseholdOptions"
                                :default-value="otherHouseholdOptions[0]?.value"
                                class="w-full min-w-0 sm:w-fit sm:min-w-44"
                                :aria-label="
                                    trans('Move :name to', {
                                        name: member.name,
                                    })
                                "
                            />
                            <Button
                                type="submit"
                                variant="outline"
                                size="sm"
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

                        <Form
                            v-bind="
                                AccountHouseholdController.destroy.form(
                                    member.accountId,
                                )
                            "
                            v-slot="{ processing }"
                        >
                            <Button
                                type="submit"
                                variant="outline"
                                size="sm"
                                :disabled="processing"
                            >
                                {{ trans('Unlink') }}
                            </Button>
                        </Form>
                    </div>

                    <div
                        v-if="member.invitationPending"
                        class="pilot-action-row"
                    >
                        <p class="text-sm text-muted-foreground">
                            <template v-if="member.invitationExpired">
                                {{
                                    trans('Link expired on :date; resend it', {
                                        date: expiry(
                                            member.invitationExpiresAt,
                                        ),
                                    })
                                }}
                            </template>
                            <template v-else>
                                {{
                                    trans('Link valid until :date', {
                                        date: expiry(
                                            member.invitationExpiresAt,
                                        ),
                                    })
                                }}
                            </template>
                        </p>

                        <Form
                            v-bind="
                                InvitationController.resend.form(
                                    member.accountId,
                                )
                            "
                            v-slot="{ errors, processing }"
                        >
                            <Button
                                type="submit"
                                variant="outline"
                                size="sm"
                                :disabled="processing"
                            >
                                {{ trans('Resend invitation') }}
                            </Button>
                            <InputError role="alert" :message="errors.domain" />
                        </Form>

                        <Form
                            v-bind="
                                InvitationController.changeEmail.form(
                                    member.accountId,
                                )
                            "
                            class="manager-form-row w-full"
                            v-slot="{ errors, processing }"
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
                                size="sm"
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
                    </div>
                </li>
            </ul>
        </SectionCard>

        <SectionCard :title="trans('Add a member')">
            <Form
                v-bind="HouseholdMemberController.store.form(household.id)"
                :reset-on-success="['name', 'email']"
                class="manager-form-row [--field-count:2]"
                v-slot="{ errors, processing }"
            >
                <FormInput
                    id="member-name"
                    name="name"
                    required
                    :label="trans('Name')"
                    :error="errors.name"
                />
                <FormInput
                    id="member-email"
                    name="email"
                    type="email"
                    required
                    :label="trans('Email')"
                    :error="errors.email"
                />
                <Button type="submit" :disabled="processing">
                    {{ trans('Send invitation') }}
                </Button>
                <InputError
                    v-if="errors.domain"
                    class="col-span-full"
                    role="alert"
                    :message="errors.domain"
                />
            </Form>
        </SectionCard>

        <DangerZone v-if="household.active">
            <p class="text-sm">{{ deactivationConsequence }}</p>
            <SettlementDetails :settlement="deactivationWarning" />
            <Button
                type="button"
                variant="destructive"
                class="min-h-11"
                :disabled="processing"
                data-test="deactivate-household"
                @click="deactivation.ask($event.currentTarget as HTMLElement)"
            >
                {{ trans('Deactivate household') }}
            </Button>
        </DangerZone>
        <ConfirmActionDialog
            :open="deactivation.open.value"
            :title="
                trans('Deactivate the household :name?', {
                    name: household.name,
                })
            "
            :description="deactivationConsequence"
            :confirm-label="trans('Deactivate household')"
            :processing="processing"
            :return-focus-to="deactivation.opener.value"
            :fallback-focus="pageHeading"
            @update:open="deactivation.setOpen"
            @confirm="deactivation.confirm"
        />
    </div>
</template>
