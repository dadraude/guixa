import { describe, expect, it } from 'vite-plus/test';
import { newsBlocks } from './newsBlocks';

// 007 R3
describe('newsBlocks', () => {
    it('groups consecutive list lines and keeps the other lines as paragraphs', () => {
        expect(newsBlocks('Intro\r\n\r\n- One\n* Two\nOutro\n- Three')).toEqual(
            [
                { type: 'paragraph', text: 'Intro' },
                { type: 'list', items: ['One', 'Two'] },
                { type: 'paragraph', text: 'Outro' },
                { type: 'list', items: ['Three'] },
            ],
        );
    });

    it('does not take a dash without a space for a list', () => {
        expect(newsBlocks('-5 €')).toEqual([
            { type: 'paragraph', text: '-5 €' },
        ]);
    });
});
