// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';
import News from './News.vue';

vi.mock('@inertiajs/vue3', () =>
    import('@/fixtures/rest-c4-landing-spec-support').then(
        (support) => support.inertiaDouble,
    ),
);
vi.mock('laravel-vue-i18n', () => ({ trans: (key: string) => key }));

describe('News page', () => {
    it('shows each release in the given order with its version, date and text (007 S2)', () => {
        const wrapper = mount(News, {
            props: {
                releases: [
                    { version: 'v2', date: '2026-12-27', text: 'Hi\n- A\n- B' },
                    { version: 'v1', date: null, text: 'First' },
                ],
            },
        });

        expect(wrapper.findAll('h2').map((title) => title.text())).toEqual([
            'v2',
            'v1',
        ]);
        expect(wrapper.findAll('time').map((time) => time.text())).toEqual([
            '27/12/2026',
        ]);
        expect(wrapper.findAll('li').map((item) => item.text())).toEqual([
            'A',
            'B',
        ]);
        expect(wrapper.text()).not.toContain('There is no news yet.');
    });

    it('shows markup as text (007 S3)', () => {
        const wrapper = mount(News, {
            props: {
                releases: [
                    { version: 'v1', date: null, text: '<b>x</b>\n- <i>y</i>' },
                ],
            },
        });

        expect(wrapper.find('b, i').exists()).toBe(false);
        expect(wrapper.text()).toContain('<b>x</b>');
        expect(wrapper.text()).toContain('<i>y</i>');
    });

    it('says there is no news yet (007 S4)', () => {
        const wrapper = mount(News, { props: { releases: [] } });

        expect(wrapper.text()).toContain('There is no news yet.');
        expect(wrapper.find('article').exists()).toBe(false);
    });
});
