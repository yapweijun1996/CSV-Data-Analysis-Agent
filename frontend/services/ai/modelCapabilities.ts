/**
 * Model capability / tier / pricing metadata shown in the Settings dialog.
 *
 * Two sources, never mixed up in the UI:
 *  - 'provider': read from the provider's own model-list response (OpenRouter publishes capabilities + pricing,
 *    Google publishes a `thinking` flag).
 *  - 'estimated': inferred from the model id by family. These are hints for the user, not a guarantee.
 *
 * Pricing is only ever shown when a provider reported it; nothing is hard-coded here.
 */
import type { Settings } from '../../types';

export interface ModelCapabilities {
    reasoning: boolean;
    vision: boolean;
    tools: boolean;
    structuredOutput: boolean;
}

export interface ModelPricing {
    /** USD per 1M input tokens. */
    inputPerMTok: number;
    /** USD per 1M output tokens. */
    outputPerMTok: number;
}

export type ModelTier = 'fast' | 'balanced' | 'strong';

export interface ModelInfo {
    id: string;
    capabilities: ModelCapabilities;
    pricing?: ModelPricing;
    source: 'provider' | 'estimated';
}

const ALL_CAPABILITIES: ModelCapabilities = { reasoning: true, vision: true, tools: true, structuredOutput: true };

/** Strip an OpenRouter-style `vendor/` prefix so family rules apply to the underlying model. */
const bareId = (id: string): string => id.includes('/') ? id.slice(id.indexOf('/') + 1) : id;

export const estimateCapabilities = (id: string): ModelCapabilities => {
    const name = bareId(id).toLowerCase();
    if (/^gemma/.test(name)) return { reasoning: false, vision: false, tools: true, structuredOutput: true };
    if (/^claude-(?:3|2|instant)/.test(name)) return { reasoning: false, vision: true, tools: true, structuredOutput: true };
    if (/^gpt-(?:3|4)/.test(name) && !/^gpt-4\.1/.test(name)) return { reasoning: false, vision: /^gpt-4(?:o|-turbo)/.test(name), tools: true, structuredOutput: true };
    if (/^gpt-4\.1/.test(name)) return { reasoning: false, vision: true, tools: true, structuredOutput: true };
    return { ...ALL_CAPABILITIES };
};

export const estimateModelInfo = (id: string): ModelInfo => ({ id, capabilities: estimateCapabilities(id), source: 'estimated' });

/** Rough speed/strength class used for the badge next to each model row. */
export const modelTier = (id: string): ModelTier => {
    const name = bareId(id).toLowerCase();
    if (/(haiku|nano|mini|lite|flash)/.test(name)) return 'fast';
    if (/(opus|fable|pro|ultra|xhigh)/.test(name)) return 'strong';
    return 'balanced';
};

export type ReasoningLevel = NonNullable<Settings['reasoningEffort']>;

/**
 * Whether a non-"off" thinking depth will actually change anything for this model.
 * 'unknown' means we have no reliable signal (custom or unrecognised id).
 */
export const reasoningSupport = (info: ModelInfo | undefined): 'yes' | 'no' | 'unknown' => {
    if (!info) return 'unknown';
    return info.capabilities.reasoning ? 'yes' : 'no';
};

export const formatUsdPerMTok = (value: number): string => {
    if (value === 0) return '$0';
    if (value < 0.01) return `<$0.01`;
    return `$${value >= 10 ? value.toFixed(0) : value.toFixed(2).replace(/\.?0+$/, '')}`;
};
