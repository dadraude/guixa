import type { DOMWrapper, VueWrapper } from '@vue/test-utils';
import { expect } from 'vite-plus/test';
import { h, type Slots } from 'vue';

// What the page's <Form> hands its slot; a spec sets it before mounting.
export const formState = {
    errors: {} as Record<string, string>,
    processing: false,
    clearErrors: () => {},
};
export const resetFormState = () => {
    formState.errors = {};
    formState.processing = false;
    formState.clearErrors = () => {};
};

// The Link double forwards `tabindex`, so a forced tab order on a link is visible to the specs.
export const inertiaDouble = {
    Head: (props: { title: string }) => h('title', props.title),
    Link: (props: { tabindex?: number }, { slots }: { slots: Slots }) =>
        h('a', { tabindex: props.tabindex }, slots.default?.()),
    Form: {
        setup:
            (_: unknown, { slots }: { slots: Slots }) =>
            () =>
                h('form', slots.default?.(formState)),
    },
};

// Shared by the C4 auth page specs: an error reads after its own field, inside that field's group.
export const expectErrorAfterField = (
    wrapper: VueWrapper,
    fieldId: string,
    message: string,
) => {
    const field = wrapper.get(`#${fieldId}`).element;
    const error = field
        .closest('.grid.gap-2')!
        .querySelector('p.text-destructive')!;
    expect(error.textContent?.trim()).toBe(message);
    expect(
        field.compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
};

// The primary action is the only button painted with the primary fill.
export const primaryActions = (wrapper: VueWrapper): DOMWrapper<Element>[] =>
    wrapper.findAll('button.bg-primary');
