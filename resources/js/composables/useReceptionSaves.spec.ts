// @vitest-environment jsdom
import { http, router } from '@inertiajs/vue3';
import { mount } from '@vue/test-utils';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, shallowRef } from 'vue';
import { toast, Toaster } from 'vue-sonner';
import { useReceptionSaves } from './useReceptionSaves';

vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

// The real Inertia router decides what interrupts what, so only the HTTP client is a double.
type Sent = {
    url: string;
    answer: (errors?: object, status?: number) => void;
    drop: () => void;
};
const sent: Sent[] = [];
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
                    drop: () => reject(new Error('offline')),
                    answer: (errors = {}, status = 200) =>
                        resolve({
                            status,
                            data: JSON.stringify({
                                ...page('/list'),
                                url: pathname.startsWith('/save')
                                    ? '/list'
                                    : pathname,
                                props: { errors },
                            }),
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

function mountPage() {
    let saves!: ReturnType<typeof useReceptionSaves>;
    const Reception = defineComponent({
        setup() {
            saves = useReceptionSaves();
            return () => h('div', { 'data-test': 'list' });
        },
    });
    const wrapper = mount(
        defineComponent({
            setup: () => () =>
                h('div', [onList.value ? h(Reception) : null, h(Toaster)]),
        }),
        { attachTo: document.body },
    );
    mounted.push(wrapper);
    return saves;
}

async function submit(
    saves: ReturnType<typeof useReceptionSaves>,
    ...keys: string[]
) {
    keys.forEach((key) =>
        saves.submit({
            key,
            url: `/save/${key}`,
            data: { received: '1' },
            errorBag: `received-${key}`,
            failure: 'Not saved.',
        }),
    );
    await vi.waitFor(() => expect(sent).toHaveLength(1));
}

const urls = () => sent.map(({ url }) => url);

async function visit(url: string) {
    const arrived = vi.fn();
    router.visit(url, { onSuccess: arrived });
    await vi.waitFor(() => expect(sent.at(-1)!.url).toBe(url));
    sent.at(-1)!.answer();
    await vi.waitFor(() => expect(arrived).toHaveBeenCalled());
}

describe('useReceptionSaves', () => {
    it('sends the second save once the first answers, each pending until its own end (R43, R46)', async () => {
        const saves = mountPage();
        await submit(saves, 'first', 'second');
        saves.submit({ key: 'first', url: '/save/again', data: {} });
        expect([...saves.pending]).toEqual(['first', 'second']);

        sent[0].answer();
        await vi.waitFor(() => expect(sent).toHaveLength(2));
        expect([...saves.pending]).toEqual(['second']);

        sent[1].answer();
        await vi.waitFor(() => expect(saves.saving.value).toBe(false));
        expect(urls()).toEqual(['/save/first', '/save/second']);
        expect(saves.errors.size).toBe(0);
    });

    it.each([
        [
            'refusal',
            (first: Sent) =>
                first.answer({ 'received-first': { domain: 'Refused.' } }),
            'Refused.',
        ],
        [
            'server failure',
            (first: Sent) => first.answer({}, 500),
            'Not saved.',
        ],
        ['network failure', (first: Sent) => first.drop(), 'Not saved.'],
        [
            'validation refusal',
            (first: Sent) =>
                first.answer({ 'received-first': { received: 'Required.' } }),
            'Required.',
        ],
    ])(
        'puts a %s on its own key and still sends the next save (R46)',
        async (_, end, message) => {
            vi.spyOn(console, 'error').mockImplementation(() => {});
            const saves = mountPage();
            await submit(saves, 'first', 'second');

            end(sent[0]);

            await vi.waitFor(() => expect(sent).toHaveLength(2));
            expect([...saves.errors]).toEqual([['first', message]]);
            sent[1].answer();
            await vi.waitFor(() => expect(saves.saving.value).toBe(false));

            saves.submit({ key: 'first', url: '/save/retry', data: {} });
            expect(saves.errors.size).toBe(0);
        },
    );

    it('lets a visit that keeps the page through, sends nothing more and marks each queued key (R46)', async () => {
        const saves = mountPage();
        await submit(saves, 'first', 'second');

        await visit('/list');

        expect(urls()).toEqual(['/save/first', '/list']);
        expect(saves.saving.value).toBe(false);
        expect([...saves.errors.keys()]).toEqual(['first', 'second']);
    });

    it('says some changes were not saved after leaving the page with one unsent (R46)', async () => {
        await submit(mountPage(), 'first', 'second');

        await visit('/elsewhere');

        expect(urls()).toEqual(['/save/first', '/elsewhere']);
        await vi.waitFor(() =>
            expect(document.body.textContent).toContain(notSaved),
        );
    });

    it('says it too when the page unmounts without interrupting the request (R46)', async () => {
        await submit(mountPage(), 'first', 'second');

        onList.value = false;

        await vi.waitFor(() =>
            expect(document.body.textContent).toContain(notSaved),
        );
    });

    it('stays quiet when leaving drops nothing unsent', async () => {
        const shown = vi.spyOn(toast, 'error');
        await submit(mountPage(), 'first');

        await visit('/elsewhere');

        expect(shown).not.toHaveBeenCalled();
    });
});
