import { describe, expect, it } from 'vitest';
import { buildAnthropicCatalog, pickAnthropicDefaults, parseAnthropicModelId } from '../services/ai/anthropicModels';

const IDS = [
    'claude-fable-5-2', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5',
    'claude-sonnet-4-6', 'claude-sonnet-4-5-20250929', 'claude-sonnet-4-5', 'claude-haiku-4-5-20251001', 'claude-opus-4-8',
    'claude-3-opus-20240229', 'not-a-model',
];

describe('anthropic model discovery', () => {
    it('parses ids and ignores unknown shapes', () => {
        expect(parseAnthropicModelId('claude-sonnet-5-5')?.version).toEqual([5, 5]);
        expect(parseAnthropicModelId('claude-opus-5')?.version).toEqual([5]);
        expect(parseAnthropicModelId('claude-3-opus-20240229')).toBeNull();
    });
    it('picks newest per role with a previous-stable fallback', () => {
        expect(pickAnthropicDefaults(IDS)).toEqual({ simple: 'claude-haiku-5-5', complex: 'claude-sonnet-5-5', fallback: 'claude-sonnet-4-6' });
    });
    it('drops dated duplicates of an alias and returns null for empty', () => {
        const list = buildAnthropicCatalog(IDS)!.models;
        expect(list).not.toContain('claude-sonnet-4-5-20250929');
        expect(list).toContain('claude-haiku-4-5-20251001');
        expect(buildAnthropicCatalog([])).toBeNull();
    });
});
