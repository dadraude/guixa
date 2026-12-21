// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vite-plus/test';
import { nextTick, ref } from 'vue';
import { useConfirmedAction } from './useConfirmedAction';

describe('useConfirmedAction', () => {
    it('closing without confirming runs nothing', () => {
        const run = vi.fn();
        const action = useConfirmedAction(run, ref(false));

        action.ask(null);
        action.setOpen(false);

        expect(run).not.toHaveBeenCalled();
        expect(action.open.value).toBe(false);
    });

    it('runs once however often confirm is pressed, and keeps the dialog open while processing', async () => {
        const processing = ref(false);
        const run = vi.fn(() => (processing.value = true));
        const action = useConfirmedAction(run, processing);
        action.ask(null);

        await action.confirm();
        await action.confirm();

        expect(run).toHaveBeenCalledTimes(1);
        expect(action.open.value).toBe(true);

        processing.value = false;
        await nextTick();

        expect(action.open.value).toBe(false);
    });

    it('ignores confirm while the page is already processing', async () => {
        const run = vi.fn();
        const action = useConfirmedAction(run, ref(true));
        action.ask(null);

        await action.confirm();

        expect(run).not.toHaveBeenCalled();
    });
});
