/**
 * Live model lists for the non-Anthropic providers (Anthropic has its own loader in anthropicModels.ts).
 *
 * - OpenRouter: public endpoint, no key. Returns capabilities and per-token pricing.
 * - Google: models.list with the user's key (sent in a header, never in the URL, so it cannot land in logs).
 * - OpenAI: /v1/models with the user's key; only ids are reported, so capabilities are estimated.
 *
 * Results are cached per provider for 6 hours (model ids only, never keys). Every failure resolves to null
 * so the dialog silently keeps its static lists.
 */
import { estimateModelInfo, type ModelCapabilities, type ModelInfo } from './modelCapabilities';

export type LiveCatalogProvider = 'google' | 'openai' | 'openrouter';

export interface ProviderModelCatalog {
    models: string[];
    info: Record<string, ModelInfo>;
}

const CACHE_PREFIX = 'provider_models_cache_v1:';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

interface CacheEntry { at: number; catalog: ProviderModelCatalog }

const readCache = (provider: LiveCatalogProvider, ignoreAge: boolean): ProviderModelCatalog | null => {
    try {
        const raw = localStorage.getItem(CACHE_PREFIX + provider);
        if (!raw) return null;
        const entry = JSON.parse(raw) as CacheEntry;
        if (!entry || !Array.isArray(entry.catalog?.models) || typeof entry.at !== 'number') return null;
        return ignoreAge || Date.now() - entry.at < CACHE_TTL_MS ? entry.catalog : null;
    } catch { return null; }
};

const writeCache = (provider: LiveCatalogProvider, catalog: ProviderModelCatalog) => {
    try { localStorage.setItem(CACHE_PREFIX + provider, JSON.stringify({ at: Date.now(), catalog } satisfies CacheEntry)); } catch { /* storage blocked */ }
};

/** Last fetched catalog of any age; synchronous, for the first render. */
export const getCachedProviderCatalog = (provider: LiveCatalogProvider): ProviderModelCatalog | null => readCache(provider, true);

const finish = (entries: ModelInfo[]): ProviderModelCatalog | null => {
    if (entries.length === 0) return null;
    const info: Record<string, ModelInfo> = {};
    for (const entry of entries) info[entry.id] = entry;
    return { models: entries.map(entry => entry.id), info };
};

interface OpenRouterModel {
    id?: unknown;
    pricing?: { prompt?: unknown; completion?: unknown };
    supported_parameters?: unknown;
    architecture?: { input_modalities?: unknown };
}

const perMTok = (value: unknown): number | null => {
    const n = typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN;
    return Number.isFinite(n) && n >= 0 ? n * 1_000_000 : null;
};

export const parseOpenRouterModels = (body: unknown): ProviderModelCatalog | null => {
    const data = (body as { data?: OpenRouterModel[] } | null)?.data;
    if (!Array.isArray(data)) return null;
    const entries: ModelInfo[] = [];
    for (const m of data) {
        if (typeof m.id !== 'string') continue;
        const params = Array.isArray(m.supported_parameters) ? m.supported_parameters.filter((p): p is string => typeof p === 'string') : [];
        const modalities = Array.isArray(m.architecture?.input_modalities) ? m.architecture.input_modalities : [];
        const capabilities: ModelCapabilities = {
            reasoning: params.includes('reasoning') || params.includes('include_reasoning'),
            vision: modalities.includes('image'),
            tools: params.includes('tools'),
            structuredOutput: params.includes('structured_outputs') || params.includes('response_format'),
        };
        const input = perMTok(m.pricing?.prompt);
        const output = perMTok(m.pricing?.completion);
        entries.push({
            id: m.id,
            capabilities,
            pricing: input !== null && output !== null ? { inputPerMTok: input, outputPerMTok: output } : undefined,
            source: 'provider',
        });
    }
    entries.sort((a, b) => a.id.localeCompare(b.id));
    return finish(entries);
};

const GOOGLE_EXCLUDE = /(embedding|tts|image|live|audio|robotics|computer-use|aqa|imagen|veo)/;

export const parseGoogleModels = (body: unknown): ProviderModelCatalog | null => {
    const models = (body as { models?: { name?: unknown; supportedGenerationMethods?: unknown; thinking?: unknown }[] } | null)?.models;
    if (!Array.isArray(models)) return null;
    const entries: ModelInfo[] = [];
    for (const m of models) {
        if (typeof m.name !== 'string') continue;
        const id = m.name.replace(/^models\//, '');
        if (!/^(gemini|gemma)-/.test(id) || GOOGLE_EXCLUDE.test(id)) continue;
        if (Array.isArray(m.supportedGenerationMethods) && !m.supportedGenerationMethods.includes('generateContent')) continue;
        const estimated = estimateModelInfo(id);
        entries.push(typeof m.thinking === 'boolean'
            ? { ...estimated, capabilities: { ...estimated.capabilities, reasoning: m.thinking }, source: 'provider' }
            : estimated);
    }
    entries.sort((a, b) => b.id.localeCompare(a.id));
    return finish(entries);
};

const OPENAI_INCLUDE = /^(gpt-5|gpt-4\.1|gpt-4o|o\d)/;
const OPENAI_EXCLUDE = /(audio|realtime|transcribe|tts|image|search|embedding|moderation|instruct|codex|chat-latest|-\d{4}-\d{2}-\d{2}$)/;

export const parseOpenAIModels = (body: unknown): ProviderModelCatalog | null => {
    const data = (body as { data?: { id?: unknown }[] } | null)?.data;
    if (!Array.isArray(data)) return null;
    const ids = data.map(d => d.id).filter((id): id is string => typeof id === 'string')
        .filter(id => OPENAI_INCLUDE.test(id) && !OPENAI_EXCLUDE.test(id))
        .sort((a, b) => b.localeCompare(a));
    return finish(ids.map(estimateModelInfo));
};

const request = async (url: string, headers: Record<string, string>, signal?: AbortSignal): Promise<unknown> => {
    const res = await fetch(url, { signal, headers });
    if (!res.ok) throw new Error(`Model list request failed (${res.status})`);
    return res.json();
};

/** Fetch (6h cache) the live model list. Returns null when a key is needed but missing, or on any failure. */
export const loadProviderCatalog = async (
    provider: LiveCatalogProvider,
    apiKey: string,
    options: { signal?: AbortSignal; force?: boolean } = {},
): Promise<ProviderModelCatalog | null> => {
    const key = apiKey.trim();
    if (provider !== 'openrouter' && !key) return null;
    if (!options.force) {
        const cached = readCache(provider, false);
        if (cached) return cached;
    }
    try {
        let catalog: ProviderModelCatalog | null;
        if (provider === 'openrouter') {
            catalog = parseOpenRouterModels(await request('https://openrouter.ai/api/v1/models', {}, options.signal));
        } else if (provider === 'google') {
            catalog = parseGoogleModels(await request(
                'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',
                { 'x-goog-api-key': key },
                options.signal,
            ));
        } else {
            catalog = parseOpenAIModels(await request('https://api.openai.com/v1/models', { Authorization: `Bearer ${key}` }, options.signal));
        }
        if (catalog) writeCache(provider, catalog);
        return catalog;
    } catch {
        return null;
    }
};
