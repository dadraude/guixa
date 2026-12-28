import { router } from '@inertiajs/vue3';
import { trans } from 'laravel-vue-i18n';
import { nextTick, onBeforeUnmount, reactive } from 'vue';
import { toast } from 'vue-sonner';
import { focusCatalogueSearch } from '@/lib/catalogueFilters';

type StatusChange = {
    id: string;
    action: string;
    trigger: HTMLInputElement | null;
};

/** Inertia interrupts an outstanding visit when the next one starts.
 * Keep one queue per list so two quick switches both save, even across a filter change.
 */
export function useProductStatusChanges() {
    const queue: StatusChange[] = [];
    const pending = reactive(new Set<string>());
    const errors = reactive(new Map<string, string>());
    onBeforeUnmount(discard);

    // Only the first change has been sent. A toast, because the list and its row errors may be leaving the screen.
    function discard() {
        const dropped = queue.splice(0);
        if (dropped.length > 1)
            toast.error(trans('Some changes were not saved.'));
        return dropped;
    }

    function submit(id: string, action: string) {
        if (pending.has(id)) return;
        const element = document.activeElement;
        const trigger =
            element instanceof HTMLInputElement && element.type === 'checkbox'
                ? element
                : null;
        pending.add(id);
        errors.delete(id);
        queue.push({ id, action, trigger });
        if (queue.length === 1) sendNext();
    }

    function abandon() {
        for (const { id } of discard()) {
            pending.delete(id);
            errors.set(id, trans('Could not change the status.'));
        }
    }

    function sendNext() {
        const { id, action, trigger } = queue[0];
        let stopped = false;
        const fail = (message?: string) => {
            errors.set(id, message ?? trans('Could not change the status.'));
        };
        router.post(
            action,
            {},
            {
                preserveScroll: true,
                onError: (messages) => fail(messages.domain),
                onCancel: () => {
                    stopped = true;
                    fail();
                },
                onNetworkError: () => {
                    fail();
                    return false;
                },
                onFinish: async () => {
                    // Another visit took over: sending the next change now would cancel it.
                    if (stopped) return abandon();
                    pending.delete(id);
                    await nextTick();
                    if (!queue.shift()) return;
                    if (queue.length) return sendNext();
                    // Disabling a checkbox drops focus. A filter may also have removed its row.
                    if (!trigger || document.activeElement !== document.body)
                        return;
                    if (trigger.isConnected)
                        trigger.focus({ preventScroll: true });
                    else focusCatalogueSearch();
                },
            },
        );
    }

    return { submit, pending, errors };
}
