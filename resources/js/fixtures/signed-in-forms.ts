import '@/../css/app.css';
import '../../../public/theme-colors.css';
import { X } from '@lucide/vue';
import { createApp, defineComponent, h, nextTick, onMounted, ref } from 'vue';
import ActiveSwitch from '@/components/ActiveSwitch.vue';
import FormInput from '@/components/FormInput.vue';
import FormSelect from '@/components/FormSelect.vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { provideLandingIdentity } from '@/composables/usePilotTheme';

/*
 * Comparison fixture for the signed-in form controls (005 T62, R44-R46). The section with .signed-in-form opts in to
 * the scoped rules; the last section is the unscoped control. Nothing is sent: it proves presentation and interaction.
 * `state` is invalid, pending, disabled or long; `mode` and `text` set the appearance and text size.
 * `surface=dialog` moves the forms into a portalled DialogContent, outside the shell, which carries the class itself.
 */
const query = new URLSearchParams(window.location.search);
const state = query.get('state');
const inDialog = query.get('surface') === 'dialog';

const producers = [
    { value: 'can-serra', label: 'Can Serra' },
    {
        value: 'long',
        label: 'Cooperativa agroecològica de la Vall de Sant Daniel i rodalies de Girona',
    },
    { value: 'closed', label: 'Can Closa', disabled: true },
];

export const SignedInForms = defineComponent({
    name: 'SignedInForms',
    setup() {
        provideLandingIdentity();

        const name = ref('Mel de romaní');
        const producer = ref(state === 'long' ? 'long' : 'can-serra');
        const errors = ref<{ name?: string; producer?: string }>({});
        const pending = ref(state === 'pending');
        const disabled = state === 'disabled';
        const sent = ref(0);
        const switchSent = ref(0);
        const switchPending = ref(state === 'pending');
        const form = ref<HTMLFormElement>();

        async function save(event?: Event) {
            event?.preventDefault();
            if (pending.value) return;

            errors.value = {
                name: name.value.trim() ? undefined : 'Enter a product name.',
                producer: producer.value ? undefined : 'Choose a producer.',
            };
            if (errors.value.name || errors.value.producer) {
                await nextTick();
                form.value
                    ?.querySelector<HTMLElement>('[aria-invalid="true"]')
                    ?.focus();
                return;
            }

            pending.value = true;
            sent.value++;
        }

        function toggle(event: Event) {
            event.preventDefault();
            if (switchPending.value) return;

            switchPending.value = true;
            switchSent.value++;
        }

        function chooseProducer(value: string) {
            producer.value = value;
            errors.value = { ...errors.value, producer: undefined };
        }

        onMounted(() => {
            if (state !== 'invalid') return;
            name.value = '';
            producer.value = '';
            void save();
        });

        /*
         * In a dialog, `as-child` wrappers replace the button's data-slot. The second one keeps the default variant,
         * so it carries no data-variant either.
         */
        const dismissals = () => {
            const cancel = h(
                Button,
                {
                    type: 'button',
                    variant: 'outline',
                    disabled,
                    'data-test': 'cancel',
                },
                () => 'Cancel',
            );
            if (!inDialog) return [cancel];

            return [
                h(DialogClose, { asChild: true }, () => cancel),
                h(DialogTrigger, { asChild: true }, () =>
                    h(
                        Button,
                        { type: 'button', disabled, 'data-test': 'add' },
                        () => 'Add another',
                    ),
                ),
            ];
        };

        const productForm = () =>
            h(
                'form',
                {
                    ref: form,
                    class: 'grid gap-4',
                    novalidate: true,
                    'aria-busy': pending.value,
                    'data-test': 'product-form',
                    'data-sent': sent.value,
                    onSubmit: save,
                },
                [
                    h(
                        FormInput,
                        {
                            id: 'name',
                            label: 'Product name',
                            describedBy: 'name-help',
                            error: errors.value.name,
                            name: 'name',
                            required: true,
                            disabled,
                            modelValue: name.value,
                            'onUpdate:modelValue': (value: string | number) =>
                                (name.value = String(value)),
                        },
                        () =>
                            h(
                                'p',
                                {
                                    id: 'name-help',
                                    class: 'text-sm text-muted-foreground',
                                },
                                'As members will read it.',
                            ),
                    ),
                    h('div', { class: 'form-field grid gap-2' }, [
                        h(Label, { for: 'producer' }, () => 'Producer'),
                        h('div', { class: 'flex gap-2' }, [
                            h(FormSelect, {
                                id: 'producer',
                                name: 'producer',
                                required: true,
                                disabled,
                                options: producers,
                                modelValue: producer.value,
                                placeholder: 'Choose a producer',
                                class: 'min-w-0 flex-1',
                                contentClass: 'signed-in-form',
                                'aria-invalid': errors.value.producer
                                    ? 'true'
                                    : undefined,
                                'aria-describedby': errors.value.producer
                                    ? 'producer-help producer-error'
                                    : 'producer-help',
                                'onUpdate:modelValue': chooseProducer,
                            }),
                            h(
                                Button,
                                {
                                    type: 'button',
                                    variant: 'outline',
                                    size: 'icon',
                                    disabled,
                                    'aria-label': 'Clear producer',
                                    'data-test': 'clear-producer',
                                    onClick: () => (producer.value = ''),
                                },
                                () => h(X),
                            ),
                        ]),
                        h(
                            'p',
                            {
                                id: 'producer-help',
                                class: 'text-sm text-muted-foreground',
                            },
                            'Who supplies it.',
                        ),
                        errors.value.producer
                            ? h(InputError, {
                                  id: 'producer-error',
                                  role: 'alert',
                                  message: errors.value.producer,
                              })
                            : null,
                    ]),
                    h('div', { class: 'flex min-h-11 items-center gap-2' }, [
                        h(Checkbox, {
                            id: 'variable',
                            name: 'variable',
                            disabled,
                        }),
                        h(
                            Label,
                            { for: 'variable' },
                            () => 'Variable quantity',
                        ),
                        h(Checkbox, { id: 'seasonal', disabled }),
                        h(Label, { for: 'seasonal' }, () => 'Seasonal'),
                    ]),
                    h(Label, { class: 'min-h-11' }, () => [
                        h(Checkbox, {
                            id: 'wrapped',
                            disabled,
                            defaultValue: disabled,
                        }),
                        h('span', 'Visible to members'),
                    ]),
                    h('div', { class: 'flex min-h-11 items-center' }, [
                        h(Checkbox, {
                            id: 'bare',
                            disabled,
                            'aria-label': 'Select product',
                        }),
                    ]),
                    h('div', { class: 'flex flex-wrap gap-2' }, [
                        h(
                            Button,
                            {
                                type: 'submit',
                                disabled: disabled || pending.value,
                                'data-test': 'save',
                            },
                            () => (pending.value ? 'Saving…' : 'Save product'),
                        ),
                        ...dismissals(),
                    ]),
                ],
            );

        const switchForm = () =>
            h(
                'form',
                {
                    'data-test': 'switch-form',
                    'data-sent': switchSent.value,
                    onSubmit: toggle,
                },
                [
                    h(ActiveSwitch, {
                        id: 'mel',
                        name: 'Mel de romaní',
                        active: true,
                        processing: disabled || switchPending.value,
                    }),
                ],
            );

        const dialog = () =>
            h(Dialog, { open: true }, () =>
                h(
                    DialogContent,
                    {
                        class: 'signed-in-form visual-panel max-h-[90svh] overflow-y-auto',
                    },
                    () => [
                        h(DialogTitle, () => 'Signed-in form'),
                        h(DialogDescription, () => 'The same controls.'),
                        productForm(),
                        switchForm(),
                    ],
                ),
            );

        return () =>
            h(
                'main',
                {
                    class: 'pilot-theme landing reference-style coop-manager-shell min-h-svh bg-background text-foreground',
                    'data-visual-root': '',
                },
                [
                    h(
                        'div',
                        {
                            class: 'pilot-page pilot-layout-page pilot-manager-page',
                        },
                        [
                            h('h1', 'Form controls'),
                            inDialog
                                ? dialog()
                                : h(
                                      'section',
                                      {
                                          class: 'visual-panel signed-in-form grid min-w-0 gap-4 rounded-lg border bg-card p-4',
                                      },
                                      [
                                          h('h2', 'Signed-in form'),
                                          productForm(),
                                          switchForm(),
                                      ],
                                  ),
                            h(
                                'section',
                                {
                                    class: 'visual-panel unscoped grid min-w-0 gap-4 rounded-lg border bg-card p-4',
                                },
                                [
                                    h('h2', 'Unscoped control'),
                                    h(
                                        Label,
                                        { for: 'baseline' },
                                        () => 'Baseline field',
                                    ),
                                    h(Input, {
                                        id: 'baseline',
                                        defaultValue: 'Mel de romaní',
                                    }),
                                    h(
                                        Button,
                                        { type: 'button', variant: 'outline' },
                                        () => 'Baseline action',
                                    ),
                                ],
                            ),
                        ],
                    ),
                ],
            );
    },
});

if (document.getElementById('app')) {
    const root = document.documentElement;
    root.classList.toggle('dark', query.get('mode') === 'dark');
    root.style.fontSize = query.get('text') === '200' ? '32px' : '16px';
    createApp(SignedInForms).mount('#app');
}
