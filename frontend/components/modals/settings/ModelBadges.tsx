import React from 'react';
import { getTranslation } from '../../../utils/localization';
import { modelTier, type ModelInfo, type ModelTier } from '../../../services/ai/modelCapabilities';

const TIER_STYLE: Record<ModelTier, string> = {
    fast: 'border-success-200 bg-success-50 text-success-700',
    balanced: 'border-info-200 bg-info-50 text-info-700',
    strong: 'border-accent-200 bg-accent-50 text-accent-700',
};

/** "Fast · low cost" / "Balanced · efficient" / "Stronger · deeper" badge derived from the model name. */
export const TierBadge: React.FC<{ modelId: string; language: string }> = ({ modelId, language }) => {
    const tier = modelTier(modelId);
    return (
        <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TIER_STYLE[tier]}`}>
            {getTranslation(`settings_badge_${tier}`, language)}
        </span>
    );
};

const CAPABILITIES: { key: keyof ModelInfo['capabilities']; labelKey: string }[] = [
    { key: 'reasoning', labelKey: 'settings_cap_reasoning' },
    { key: 'vision', labelKey: 'settings_cap_vision' },
    { key: 'tools', labelKey: 'settings_cap_tools' },
    { key: 'structuredOutput', labelKey: 'settings_cap_structured' },
];

/** Capability chips. Supported ones are highlighted; unsupported ones are struck through and muted. */
export const CapabilityChips: React.FC<{ info: ModelInfo; language: string }> = ({ info, language }) => (
    <ul
        className="flex flex-wrap gap-1.5"
        title={getTranslation(info.source === 'provider' ? 'settings_cap_reported' : 'settings_cap_estimated', language)}
    >
        {CAPABILITIES.map(({ key, labelKey }) => {
            const supported = info.capabilities[key];
            return (
                <li
                    key={key}
                    className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                        supported ? 'border-slate-200 bg-slate-100 text-slate-700' : 'border-dashed border-slate-200 text-slate-400 line-through'
                    }`}
                >
                    {getTranslation(labelKey, language)}
                </li>
            );
        })}
    </ul>
);
