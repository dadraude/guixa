// @vitest-environment jsdom
import { http, router } from '@inertiajs/vue3';
import { mount } from '@vue/test-utils';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, shallowRef } from 'vue';
import { toast, Toaster } from 'vue-sonner';
import { useProductStatusChanges } from './useProductStatusChanges';

vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// The real Inertia router decides what interrupts what, so only the HTTP client is a double.
const sent: { url: string; answer: () => void }[] = [];
const page = (url: string) => ({
    component: 'Page',
    url,
    version: '1',
    props: { errors: {} },
    flash: {},
    rescuedProps: [],
    rememberedState: {},
});

beforeAll(async () => {
    window.scrollTo = () => {};
    http.setClient({
        request: (config: { url: string; signal?: AbortSignal }) =>
            new Promise((resolve, reject) => {
                const { pathname } = new URL(
                    config.url,
                    window.location.origin,
                );
                config.signal?.addEventListener('abort', () =>
                    reject(
                        Object.assign(new Error('aborted'), {
                            name: 'AbortError',
                        }),
                    ),
                );
                sent.push({
                    url: pathname,
                    answer: () =>
                        resolve({
                            status: 200,
                            data: JSON.stringify(page(pathname)),
                            headers: { 'x-inertia': 'true' },
                        }),
                });
            }),
    });
    window.matchMedia = () =>
        ({ matches: false, addEventListener: () => {} }) as never;
    router.init({
        initialPage: page('/list'),
        resolveComponent: async () => ({}),
        swapComponent: async ({ page: next }) => {
            // As in the app: another page unmounts the list, the toaster's layout stays.
            onList.value = next.url === '/list';
        },
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
});

const onList = shallowRef(true);
const mounted: { unmount: () => void }[] = [];
const notSaved = 'Some changes were not saved.';

afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount());
    toast.dismiss();
    sent.splice(0);
    onList.value = true;
    vi.restoreAllMocks();
});

function mountList() {
    let changes!: ReturnType<typeof useProductStatusChanges>;
    const List = defineComponent({
        setup() {
            changes = useProductStatusChanges();
            return () => h('div', { 'data-test': 'list' });
        },
    });
    const wrapper = mount(
        defineComponent({
            setup: () => () =>
                h('div', [onList.value ? h(List) : null, h(Toaster)]),
        }),
        { attachTo: document.body },
    );
    mounted.push(wrapper);
    return changes;
}

async function visit(url: string) {
    const arrived = vi.fn();
    router.visit(url, { onSuccess: arrived });
    await vi.waitFor(() => expect(sent.at(-1)!.url).toBe(url));
    sent.at(-1)!.answer();
    await vi.waitFor(() => expect(arrived).toHaveBeenCalled());
}

async function submit(
    changes: ReturnType<typeof useProductStatusChanges>,
    ...ids: string[]
) {
    ids.forEach((id) => changes.submit(id, `/${id}`));
    await vi.waitFor(() => expect(sent).toHaveLength(1));
}

describe('useProductStatusChanges', () => {
    it('lets a visit that keeps the page through, sends nothing more and marks each queued row', async () => {
        const changes = mountList();
        await submit(changes, 'first', 'second');

        await visit('/list');

        expect(sent.map(({ url }) => url)).toEqual(['/first', '/list']);
        expect([...changes.pending]).toEqual([]);
        expect([...changes.errors.keys()]).toEqual(['first', 'second']);
    });

    it('says some changes were not saved after leaving the page with one unsent', async () => {
        await submit(mountList(), 'first', 'second');

        await visit('/elsewhere');

        expect(document.querySelector('[data-test="list"]')).toBeNull();
        expect(sent.map(({ url }) => url)).toEqual(['/first', '/elsewhere']);
        await vi.waitFor(() =>
            expect(document.body.textContent).toContain(notSaved),
        );
    });

    it('says it too when the page unmounts without interrupting the request', async () => {
        const shown = vi.spyOn(toast, 'error');
        await submit(mountList(), 'first', 'second');

        onList.value = false;

        await vi.waitFor(() =>
            expect(document.body.textContent).toContain(notSaved),
        );
        expect(shown).toHaveBeenCalledTimes(1);
    });

    it('stays quiet when leaving drops nothing unsent', async () => {
        const shown = vi.spyOn(toast, 'error');
        await submit(mountList(), 'first');

        await visit('/elsewhere');

        expect(shown).not.toHaveBeenCalled();
    });
});
