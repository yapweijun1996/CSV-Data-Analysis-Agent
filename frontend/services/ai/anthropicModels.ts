/**
 * Auto-discovery of Anthropic models via GET /v1/models, so dropdowns and defaults
 * track the newest release without a code change. Static ids in config/modelDefaults.ts
 * are only the offline / no-key fallback.
 */
import {
    ANTHROPIC_MODELS,
    DEFAULT_ANTHROPIC_SIMPLE_MODEL,
    DEFAULT_ANTHROPIC_COMPLEX_MODEL,
    DEFAULT_FALLBACK_MODEL,
} from '../../config/modelDefaults';

export type AnthropicFamily = 'haiku' | 'sonnet' | 'opus' | 'fable';

export interface ParsedAnthropicModel {
    id: string;
    family: AnthropicFamily;
    version: number[];
    dated: boolean;
}

export interface AnthropicModelDefaults {
    simple: string;
    complex: string;
    fallback: string;
}

export interface AnthropicModelCatalog {
    models: string[];
    defaults: AnthropicModelDefaults;
}

const MODELS_URL = 'https://api.anthropic.com/v1/models?limit=1000';
const CACHE_KEY = 'anthropic_models_cache_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

// claude-sonnet-5-5, claude-opus-5, claude-haiku-4-5-20251001, claude-fable-5-2
const MODEL_ID_RE = /^claude-(haiku|sonnet|opus|fable)-(\d+)(?:-(\d{1,2}))?(-\d{8})?$/;

export const parseAnthropicModelId = (id: string): ParsedAnthropicModel | null => {
    const m = MODEL_ID_RE.exec(id);
    if (!m) return null;
    const version = [Number(m[2])];
    if (m[3] !== undefined) version.push(Number(m[3]));
    return { id, family: m[1] as AnthropicFamily, version, dated: Boolean(m[4]) };
};

const compareVersion = (a: number[], b: number[]): number => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const d = (a[i] ?? 0) - (b[i] ?? 0);
        if (d !== 0) return d;
    }
    return 0;
};

/** Newest first; at equal version the undated alias wins over a dated snapshot. */
const compareNewest = (a: ParsedAnthropicModel, b: ParsedAnthropicModel): number =>
    compareVersion(b.version, a.version) || Number(a.dated) - Number(b.dated);

/** Sorted ids (newest first, grouped by family order haiku/sonnet/opus/fable) with dated duplicates dropped. */
export const buildAnthropicModelList = (ids: readonly string[]): string[] => {
    const parsed = ids.map(parseAnthropicModelId).filter((p): p is ParsedAnthropicModel => p !== null);
    const aliasKeys = new Set(parsed.filter(p => !p.dated).map(p => `${p.family}:${p.version.join('.')}`));
    const kept = parsed.filter(p => !p.dated || !aliasKeys.has(`${p.family}:${p.version.join('.')}`));
    const order: AnthropicFamily[] = ['haiku', 'sonnet', 'opus', 'fable'];
    kept.sort((a, b) => order.indexOf(a.family) - order.indexOf(b.family) || compareNewest(a, b));
    return kept.map(p => p.id);
};

const latestOf = (list: ParsedAnthropicModel[], family: AnthropicFamily): ParsedAnthropicModel[] =>
    list.filter(p => p.family === family).sort(compareNewest);

/**
 * chat (simple) = latest haiku; analysis (complex) = latest sonnet (opus if no sonnet);
 * fallback = previous stable sonnet (the one before the complex model), else latest haiku.
 */
export const pickAnthropicDefaults = (ids: readonly string[]): AnthropicModelDefaults => {
    const parsed = buildAnthropicModelList(ids).map(parseAnthropicModelId).filter((p): p is ParsedAnthropicModel => p !== null);
    const haiku = latestOf(parsed, 'haiku');
    const sonnet = latestOf(parsed, 'sonnet');
    const opus = latestOf(parsed, 'opus');
    const simple = haiku[0]?.id ?? sonnet[0]?.id ?? DEFAULT_ANTHROPIC_SIMPLE_MODEL;
    const complex = sonnet[0]?.id ?? opus[0]?.id ?? DEFAULT_ANTHROPIC_COMPLEX_MODEL;
    const fallback = sonnet[1]?.id ?? haiku[0]?.id ?? opus[0]?.id ?? DEFAULT_FALLBACK_MODEL.anthropic;
    return { simple, complex, fallback: fallback === complex ? simple : fallback };
};

export const buildAnthropicCatalog = (ids: readonly string[]): AnthropicModelCatalog | null => {
    const models = buildAnthropicModelList(ids);
    if (models.length === 0) return null;
    return { models, defaults: pickAnthropicDefaults(models) };
};

export const getStaticAnthropicCatalog = (): AnthropicModelCatalog => ({
    models: [...ANTHROPIC_MODELS],
    defaults: {
        simple: DEFAULT_ANTHROPIC_SIMPLE_MODEL,
        complex: DEFAULT_ANTHROPIC_COMPLEX_MODEL,
        fallback: DEFAULT_FALLBACK_MODEL.anthropic,
    },
});

interface CacheEntry { at: number; ids: string[] }

const readCache = (): CacheEntry | null => {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as CacheEntry;
        return Array.isArray(parsed.ids) && typeof parsed.at === 'number' ? parsed : null;
    } catch { return null; }
};

const writeCache = (ids: string[]) => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), ids } satisfies CacheEntry)); } catch { /* storage blocked */ }
};

/** Last successfully fetched catalog (any age), or the static fallback. Synchronous, for initial render. */
export const getCachedAnthropicCatalog = (): AnthropicModelCatalog =>
    buildAnthropicCatalog(readCache()?.ids ?? []) ?? getStaticAnthropicCatalog();

interface ModelsResponse { data?: { id?: unknown }[] }

/** Fetch the live model list with the user's key. Throws on network / auth failure. */
export const fetchAnthropicModelIds = async (apiKey: string, signal?: AbortSignal): Promise<string[]> => {
    const res = await fetch(MODELS_URL, {
        signal,
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
        },
    });
    if (!res.ok) throw new Error(`Anthropic models request failed (${res.status})`);
    const body = (await res.json()) as ModelsResponse;
    return (body.data ?? []).map(d => d.id).filter((id): id is string => typeof id === 'string');
};

/** Fetch (with 6h cache) and build the catalog. Returns null when the key is empty or the request fails. */
export const loadAnthropicCatalog = async (
    apiKey: string,
    opts: { force?: boolean; signal?: AbortSignal } = {},
): Promise<AnthropicModelCatalog | null> => {
    if (!apiKey.trim()) return null;
    const cached = readCache();
    if (!opts.force && cached && Date.now() - cached.at < CACHE_TTL_MS) {
        const fromCache = buildAnthropicCatalog(cached.ids);
        if (fromCache) return fromCache;
    }
    try {
        const ids = await fetchAnthropicModelIds(apiKey.trim(), opts.signal);
        const catalog = buildAnthropicCatalog(ids);
        if (catalog) writeCache(ids);
        return catalog;
    } catch {
        return null;
    }
};

// Previously hardcoded defaults; auto-upgraded to the newest model once the live list is fetched.
export const LEGACY_ANTHROPIC_DEFAULTS: ReadonlySet<string> = new Set(['claude-haiku-4-5', 'claude-sonnet-4-5', 'claude-sonnet-4-6']);

interface AnthropicModelSelection { simpleModel: string; complexModel: string; fallbackModel?: string }

/** Replace missing / unavailable / legacy-default selections with the newest default of their role. */
export const upgradeAnthropicSelection = <T extends AnthropicModelSelection>(selection: T, catalog: AnthropicModelCatalog): T => {
    const valid = new Set(catalog.models);
    const stale = (id: string | undefined, pick: string) => !id || !valid.has(id) || LEGACY_ANTHROPIC_DEFAULTS.has(id) ? pick : id;
    const simpleModel = stale(selection.simpleModel, catalog.defaults.simple);
    const complexModel = stale(selection.complexModel, catalog.defaults.complex);
    const fallbackModel = stale(selection.fallbackModel, catalog.defaults.fallback);
    return simpleModel === selection.simpleModel && complexModel === selection.complexModel && fallbackModel === selection.fallbackModel
        ? selection
        : { ...selection, simpleModel, complexModel, fallbackModel };
};
