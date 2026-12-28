// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { nextTick } from 'vue';
import HouseholdRename from './HouseholdRename.vue';

const formState = vi.hoisted(() => ({
    errors: {} as Record<string, string>,
    submits: 0,
    processing: false,
}));

vi.mock('@inertiajs/vue3', async () => {
    const { defineComponent, h } = await import('vue');

    return {
        // A real `Form` only sends a request on `submit`, so counting it is counting requests.
        Form: defineComponent({
            setup:
                (_, { attrs, slots }) =>
                () =>
                    h(
                        'form',
                        {
                            ...attrs,
                            onSubmit: (event: Event) => {
                                event.preventDefault();
                                formState.submits++;
                            },
                        },
                        slots.default?.({
                            errors: formState.errors,
                            processing: formState.processing,
                        }),
                    ),
        }),
    };
});
vi.mock('laravel-vue-i18n', () => ({
    trans: (key: string, replacements: Record<string, string> = {}) =>
        Object.entries(replacements).reduce(
            (text, [name, value]) => text.replace(`:${name}`, value),
            key,
        ),
}));

const household = { id: 'household-1', name: 'Can Puig' };

const mountEditing = async () => {
    const wrapper = mount(HouseholdRename, {
        props: { household },
        attachTo: document.body,
    });
    await wrapper.get('[data-test="rename-household"]').trigger('click');
    await nextTick();

    return wrapper;
};
const pencil = () =>
    document.body.querySelector<HTMLElement>('[data-test="rename-household"]');

beforeEach(() => {
    formState.errors = {};
    formState.submits = 0;
    formState.processing = false;
});
afterEach(() => {
    document.body.innerHTML = '';
});

describe('HouseholdRename', () => {
    it.each([
        {
            trigger: 'Escape',
            leave: (wrapper: Awaited<ReturnType<typeof mountEditing>>) =>
                wrapper.get('input').trigger('keydown', { key: 'Escape' }),
        },
        {
            trigger: 'Cancel',
            leave: (wrapper: Awaited<ReturnType<typeof mountEditing>>) =>
                wrapper.get('button[type="button"]').trigger('click'),
        },
    ])(
        '$trigger restores the title with no request and focus on the pencil',
        async ({ leave }) => {
            const wrapper = await mountEditing();

            await leave(wrapper);
            await nextTick();

            expect(wrapper.find('form').exists()).toBe(false);
            expect(formState.submits).toBe(0);
            expect(document.activeElement).toBe(pencil());
            wrapper.unmount();
        },
    );

    it('The pencil, named after the household, opens a Name field with Save and Cancel', async () => {
        const wrapper = mount(HouseholdRename, {
            props: { household },
            attachTo: document.body,
        });
        const button = wrapper.get('[data-test="rename-household"]');

        expect(button.attributes('aria-label')).toBe('Rename Can Puig');
        expect(wrapper.find('form').exists()).toBe(false);

        await button.trigger('click');
        await nextTick();
        const form = wrapper.get('form');
        const input = wrapper.get<HTMLInputElement>('input');

        expect(form.attributes('action')).toContain(
            '/manage/households/household-1',
        );
        expect([input.element.name, input.element.value]).toEqual([
            'name',
            'Can Puig',
        ]);
        expect(input.element.labels?.[0].textContent).toBe('Name');
        expect(document.activeElement).toBe(input.element);
        expect(form.findAll('button').map((item) => item.text())).toEqual([
            'Rename',
            'Cancel',
        ]);
        expect(wrapper.find('[data-test="rename-household"]').exists()).toBe(
            false,
        );
        wrapper.unmount();
    });

    it('Saving leaves edit mode and puts focus on the pencil', async () => {
        const wrapper = await mountEditing();

        await wrapper.get('form').trigger('success');
        await nextTick();

        expect(wrapper.find('form').exists()).toBe(false);
        expect(document.activeElement).toBe(pencil());
        wrapper.unmount();
    });

    it('A validation error keeps edit mode and shows the name and domain errors', async () => {
        formState.errors = {
            name: 'The name is required',
            domain: 'That name is taken',
        };
        const wrapper = await mountEditing();

        expect(wrapper.get('form').text()).toContain('The name is required');
        expect(wrapper.get('form').text()).toContain('That name is taken');
        expect(wrapper.get('input').attributes('aria-invalid')).toBe('true');
        wrapper.unmount();
    });

    it('A refused rename keeps the draft and moves focus to the field', async () => {
        const wrapper = await mountEditing();
        const input = wrapper.get<HTMLInputElement>('input');
        await input.setValue('Can Rovira');
        input.element.blur();

        await wrapper.get('form').trigger('error');
        await nextTick();

        expect(input.element.value).toBe('Can Rovira');
        expect(document.activeElement).toBe(input.element);
        wrapper.unmount();
    });

    it('A pending rename shows progress in the button and cannot be sent again', async () => {
        formState.processing = true;
        const wrapper = await mountEditing();
        const submit = wrapper.get<HTMLButtonElement>('button[type="submit"]');

        expect(submit.find('[role="status"]').exists()).toBe(true);
        expect(submit.element.disabled).toBe(true);
        wrapper.unmount();
    });
});
