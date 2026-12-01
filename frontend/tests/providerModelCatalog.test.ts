import { describe, expect, it } from 'vitest';
import { parseGoogleModels, parseOpenAIModels, parseOpenRouterModels } from '../services/ai/providerModelCatalog';
import { estimateCapabilities, formatUsdPerMTok, modelTier, reasoningSupport } from '../services/ai/modelCapabilities';

describe('providerModelCatalog parsers', () => {
    it('reads OpenRouter capabilities and converts per-token pricing to USD per 1M tokens', () => {
        const catalog = parseOpenRouterModels({
            data: [{
                id: 'vendor/model-a',
                pricing: { prompt: '0.000001', completion: '0.000005' },
                supported_parameters: ['tools', 'reasoning', 'structured_outputs'],
                architecture: { input_modalities: ['text', 'image'] },
            }, { id: 'vendor/model-b', supported_parameters: [], architecture: { input_modalities: ['text'] } }],
        });
        const a = catalog?.info['vendor/model-a'];
        expect(a?.capabilities).toEqual({ reasoning: true, vision: true, tools: true, structuredOutput: true });
        expect(a?.pricing?.inputPerMTok).toBeCloseTo(1);
        expect(a?.pricing?.outputPerMTok).toBeCloseTo(5);
        expect(catalog?.info['vendor/model-b'].pricing).toBeUndefined();
        expect(catalog?.info['vendor/model-b'].capabilities.tools).toBe(false);
    });

    it('keeps only generateContent Gemini/Gemma chat models from Google', () => {
        const catalog = parseGoogleModels({
            models: [
                { name: 'models/gemini-3-flash', supportedGenerationMethods: ['generateContent'], thinking: true },
                { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] },
                { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
                { name: 'models/gemini-3-pro-image', supportedGenerationMethods: ['generateContent'] },
            ],
        });
        expect(catalog?.models).toEqual(['gemini-3-flash']);
        expect(catalog?.info['gemini-3-flash'].source).toBe('provider');
    });

    it('filters OpenAI ids to chat models without dated snapshots', () => {
        const catalog = parseOpenAIModels({ data: [{ id: 'gpt-5-mini' }, { id: 'gpt-5-mini-2025-08-07' }, { id: 'text-embedding-3-small' }, { id: 'gpt-4o-audio-preview' }, { id: 'o3' }] });
        expect(catalog?.models.sort()).toEqual(['gpt-5-mini', 'o3']);
    });

    it('returns null for malformed bodies', () => {
        expect(parseOpenRouterModels({})).toBeNull();
        expect(parseGoogleModels(null)).toBeNull();
        expect(parseOpenAIModels({ data: [] })).toBeNull();
    });
});

describe('modelCapabilities', () => {
    it('classifies tiers and estimates reasoning support by family', () => {
        expect(modelTier('claude-haiku-5-5')).toBe('fast');
        expect(modelTier('claude-sonnet-5-5')).toBe('balanced');
        expect(modelTier('anthropic/claude-opus-5.5')).toBe('strong');
        expect(estimateCapabilities('gemma-4-31b-it').reasoning).toBe(false);
        expect(reasoningSupport(undefined)).toBe('unknown');
    });
    it('formats prices compactly', () => {
        expect(formatUsdPerMTok(3)).toBe('$3');
        expect(formatUsdPerMTok(0.25)).toBe('$0.25');
        expect(formatUsdPerMTok(0)).toBe('$0');
    });
});
