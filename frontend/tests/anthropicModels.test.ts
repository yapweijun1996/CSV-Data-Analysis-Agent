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

import { resolvePiModel, resolvePiThinkingLevel } from '../services/agent/runtime/pi/piProvider';
import type { Settings } from '../types';

describe('Pi adaptive thinking for uncatalogued Anthropic ids', () => {
    const base = { provider: 'anthropic', anthropicApiKey: 'k', reasoningEffort: 'medium' } as unknown as Settings;
    it.each(['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-2', 'claude-opus-5-5'])('%s uses adaptive thinking', id => {
        const model = resolvePiModel({ ...base, simpleModel: id, complexModel: id } as Settings);
        expect((model.compat as { forceAdaptiveThinking?: boolean } | undefined)?.forceAdaptiveThinking).toBe(true);
        expect(model.id).toBe(id);
    });
    it('keeps budget thinking for legacy 4.5 models and never selects off for new ones', () => {
        const old = resolvePiModel({ ...base, simpleModel: 'claude-haiku-4-5', complexModel: 'claude-haiku-4-5' } as Settings);
        expect((old.compat as { forceAdaptiveThinking?: boolean } | undefined)?.forceAdaptiveThinking).not.toBe(true);
        const off = { ...base, reasoningEffort: 'off', simpleModel: 'claude-haiku-5-5', complexModel: 'claude-haiku-5-5' } as Settings;
        expect(resolvePiThinkingLevel(off)).not.toBe('off');
    });
});

describe('Pi request body for Claude 5.5', () => {
    it.each(['claude-sonnet-5-5', 'claude-haiku-5-5'])('sends adaptive thinking + effort for %s', async id => {
        const { createPiProviderStream, resolvePiThinkingLevel: level } = await import('../services/agent/runtime/pi/piProvider');
        const settings = { provider: 'anthropic', anthropicApiKey: 'sk-ant-test', reasoningEffort: 'medium', simpleModel: id, complexModel: id } as unknown as Settings;
        let body: any;
        const realFetch = globalThis.fetch;
        globalThis.fetch = (async (_u: unknown, init?: RequestInit) => { body = JSON.parse(String(init?.body)); return new Response('{}', { status: 400 }); }) as typeof fetch;
        try {
            const stream = createPiProviderStream(settings)(resolvePiModel(settings), { messages: [{ role: 'user', content: 'hi', timestamp: Date.now() }] } as never, { reasoning: level(settings) } as never);
            for await (const _ of stream as AsyncIterable<unknown>) { /* drain */ }
        } finally { globalThis.fetch = realFetch; }
        expect(body.thinking.type).toBe('adaptive');
        expect(body.thinking.budget_tokens).toBeUndefined();
        expect(body.output_config?.effort).toBe('medium');
    });
});

import { upgradeAnthropicSelection } from '../services/ai/anthropicModels';
describe('upgradeAnthropicSelection', () => {
    const catalog = buildAnthropicCatalog(IDS)!;
    it('upgrades legacy defaults, keeps explicit valid choices', () => {
        const up = upgradeAnthropicSelection({ simpleModel: 'claude-haiku-4-5', complexModel: 'claude-opus-5-5', fallbackModel: 'claude-sonnet-4-5' }, catalog);
        expect(up).toEqual({ simpleModel: 'claude-haiku-5-5', complexModel: 'claude-opus-5-5', fallbackModel: 'claude-sonnet-4-6' });
        const same = { simpleModel: 'claude-haiku-5-5', complexModel: 'claude-sonnet-5-5', fallbackModel: 'claude-opus-4-8' };
        expect(upgradeAnthropicSelection(same, catalog)).toBe(same);
    });
});
