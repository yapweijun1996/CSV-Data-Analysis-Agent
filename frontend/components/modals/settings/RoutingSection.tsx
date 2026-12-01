import React from 'react';
import { getTranslation } from '../../../utils/localization';
import { formatUsdPerMTok, type ModelInfo } from '../../../services/ai/modelCapabilities';
import { IconRoute, IconShieldCheck } from '../../../icons/IconSettingsGlyphs';
import { CapabilityChips, TierBadge } from './ModelBadges';
import { SectionHeader } from './SectionHeader';
import type { ModelRow } from './ModelConfigSection';

interface RoutingSectionProps {
    rows: ModelRow[];
    infoFor: (modelId: string) => ModelInfo;
    language: string;
    /** Hide the per-model summary for the Default provider (its model is fixed server-side). */
    showModels: boolean;
}

const ROLE_LABEL_KEY: Record<ModelRow['name'], string> = {
    simpleModel: 'settings_routing_role_chat',
    complexModel: 'settings_routing_role_analysis',
    fallbackModel: 'settings_routing_role_fallback',
};

/** Read-only routing overview: which model serves which role, its capabilities and (when reported) price, plus the fallback rule. */
export const RoutingSection: React.FC<RoutingSectionProps> = ({ rows, infoFor, language, showModels }) => (
    <div className="space-y-6">
        {showModels && (
            <section aria-labelledby="settings-routing-heading" className="space-y-3">
                <SectionHeader
                    id="settings-routing-heading"
                    icon={<IconRoute className="h-5 w-5" />}
                    title={getTranslation('settings_routing_title', language)}
                    description={getTranslation('settings_routing_subtitle', language)}
                />
                <ul className="space-y-3">
                    {rows.map(row => {
                        const info = infoFor(row.value);
                        const pricing = info.pricing;
                        return (
                            <li key={row.name} className="rounded-xl border border-slate-200 bg-white p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-[13px] font-medium text-slate-500">{getTranslation(ROLE_LABEL_KEY[row.name], language)}</p>
                                        <p className="break-all text-base font-semibold text-slate-900">{row.value}</p>
                                    </div>
                                    <TierBadge modelId={row.value} language={language} />
                                </div>
                                <div className="mt-3"><CapabilityChips info={info} language={language} /></div>
                                <p className="mt-3 text-[13px] leading-5 text-slate-600">
                                    <span className="font-medium text-slate-700">{getTranslation('settings_pricing_label', language)}: </span>
                                    {pricing
                                        ? getTranslation('settings_pricing_io', language, {
                                            input: formatUsdPerMTok(pricing.inputPerMTok),
                                            output: formatUsdPerMTok(pricing.outputPerMTok),
                                        })
                                        : <span className="text-slate-500">{getTranslation('settings_pricing_unavailable', language)}</span>}
                                </p>
                            </li>
                        );
                    })}
                </ul>
            </section>
        )}

        <section aria-labelledby="settings-fallback-heading" className="space-y-3">
            <SectionHeader
                id="settings-fallback-heading"
                icon={<IconShieldCheck className="h-5 w-5" />}
                title={getTranslation('settings_fallback_policy_title', language)}
            />
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] leading-6 text-slate-700">
                {getTranslation('settings_fallback_policy_body', language)}
            </p>
        </section>
    </div>
);
