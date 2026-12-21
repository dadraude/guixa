import { nextTick, ref, watch } from 'vue';
import type { Ref } from 'vue';

/**
 * State of one destructive action behind a confirmation (R35 confirm contract): the dialog opens from an
 * opener, a close sends nothing, and a confirm runs the action once.
 */
export function useConfirmedAction(
    run: () => void,
    processing: Ref<boolean>,
) {
    const open = ref(false);
    const opener = ref<HTMLElement | null>(null);
    let submitted = false;

    const ask = (from?: HTMLElement | null) => {
        opener.value =
            from ??
            (document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null);
        submitted = false;
        open.value = true;
    };

    const setOpen = (value: boolean) => {
        open.value = value;
    };

    const confirm = async () => {
        if (submitted || processing.value) return;
        submitted = true;
        run();
        await nextTick();
        if (!processing.value) open.value = false;
    };

    watch(processing, (isProcessing) => {
        if (!isProcessing && submitted) open.value = false;
    });

    return { open, opener, ask, setOpen, confirm };
}
