import { router } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { computed, onBeforeUnmount, reactive, shallowReactive } from 'vue';
import { toast } from 'vue-sonner';

export type ReceptionSave = {
    /** What is pending and owns the error: a product's total, or the page's allocation controls. */
    key: string;
    url: string;
    data: Record<string, string | boolean>;
    /** Keeps a refusal out of the page-level error. */
    errorBag?: string;
    /** Shown on the key when the save ends without an answer. */
    failure?: string;
};

/** Inertia interrupts an outstanding visit when the next one starts.
 * Keep one queue per reception so two saves in a row both reach the server.
 */
export function useReceptionSaves() {
    const queue = shallowReactive<ReceptionSave[]>([]);
    const pending = reactive(new Set<string>());
    const errors = reactive(new Map<string, string>());
    const interrupted = reactive(new Set<string>());
    const saving = computed(() => pending.size > 0);
    onBeforeUnmount(discard);

    // Only the first save has been sent. A toast, because the page and its row errors may be leaving the screen.
    function discard() {
        const dropped = queue.splice(0);
        if (dropped.length > 1)
            toast.error(trans('Some changes were not saved.'));
        return dropped;
    }

    function submit(save: ReceptionSave) {
        if (pending.has(save.key)) return;
        pending.add(save.key);
        errors.delete(save.key);
        interrupted.delete(save.key);
        queue.push(save);
        if (queue.length === 1) sendNext();
    }

    function fail({ key, failure }: ReceptionSave, message = failure) {
        if (message) errors.set(key, message);
    }

    function abandon() {
        for (const save of discard()) {
            pending.delete(save.key);
            interrupted.add(save.key);
            fail(save);
        }
    }

    function sendNext() {
        const save = queue[0];
        let stopped = false;
        router.put(save.url, save.data, {
            preserveScroll: true,
            errorBag: save.errorBag,
            onError: (messages) =>
                fail(save, messages.domain ?? messages.received),
            onCancel: () => (stopped = true),
            onHttpException: () => fail(save),
            onNetworkError: () => {
                fail(save);
                return false;
            },
            onFinish: () => {
                // Another visit took over: sending the next save now would cancel it.
                if (stopped) return abandon();
                pending.delete(save.key);
                queue.shift();
                if (queue.length) sendNext();
            },
        });
    }

    return { submit, pending, errors, interrupted, saving };
}
