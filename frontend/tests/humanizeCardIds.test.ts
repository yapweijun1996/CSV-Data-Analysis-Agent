import { describe, expect, it } from 'vitest';
import { humanizeCardIds } from '../utils/humanizeCardIds';

describe('humanizeCardIds', () => {
    const titles = new Map([['card-1796097353134-0.32463134847902786', 'Total Resale Price by Town']]);

    it('replaces a known id with the chart title', () => {
        expect(humanizeCardIds('Tampines is highest. Evidence: card-1796097353134-0.32463134847902786', titles))
            .toBe('Tampines is highest. Evidence: 「Total Resale Price by Town」');
    });

    it('drops unknown ids and the label that pointed at them', () => {
        expect(humanizeCardIds('结论如下。\n支持卡片：card-1796097353134-0.1', new Map())).toBe('结论如下。');
    });

    it('leaves text without ids unchanged', () => {
        expect(humanizeCardIds('No ids here.', titles)).toBe('No ids here.');
    });
});
