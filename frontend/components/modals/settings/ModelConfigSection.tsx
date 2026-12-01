import React from 'react';
import type { Settings } from '../../../types';
import { getTranslation } from '../../../utils/localization';
import { type ModelInfo } from '../../../services/ai/modelCapabilities';
import { Combobox } from '../../ui/Combobox';
import { FIELD_CLASS } from '../../ui/formStyles';
import { IconBars, IconChatBubble, IconDatabase } from '../../../icons/IconSettingsGlyphs';
import { CapabilityChips, TierBadge } from './ModelBadges';
import type { SvgIcon } from './settingsConfig';

export type ModelFieldName = 'simpleModel' | 'complexModel' | 'fallbackModel';

export interface ModelRow {
    name: ModelFieldName;
    labelKey: string;
    hintKey: string;
    value: string;
    Icon: SvgIcon;
}

export const buildModelRows = (settings: Settings, fallbackDefault: string): ModelRow[] => [
    { name: 'simpleModel', labelKey: 'settings_simple_model', hintKey: 'settings_simple_model_hint', value: settings.simpleModel, Icon: IconChatBubble },
    { name: 'complexModel', labelKey: 'settings_complex_model', hintKey: 'settings_complex_model_hint', value: settings.complexModel, Icon: IconBars },
    { name: 'fallbackModel', labelKey: 'settings_fallback_model', hintKey: 'settings_fallback_model_hint', value: settings.fallbackModel || fallbackDefault, Icon: IconDatabase },
];

interface ModelConfigSectionProps {
    rows: ModelRow[];
    options: string[];
    infoFor: (modelId: string) => ModelInfo;
    language: string;
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

/** One self-contained field group per model role: label + description + picker + tier badge + capability chips. */
export const ModelConfigSection: React.FC<ModelConfigSectionProps> = ({ rows, options, infoFor, language, onChange }) => (
    <div className="space-y-3">
        {rows.map(({ name, labelKey, hintKey, value, Icon }) => (
            <div key={name} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] sm:items-center">
                    <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-600" aria-hidden="true">
                            <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <label htmlFor={name} className="block text-base font-semibold text-slate-900">
                                {getTranslation(labelKey, language)}
                            </label>
                            <p className="mt-0.5 text-[13px] leading-5 text-slate-500">{getTranslation(hintKey, language)}</p>
                        </div>
                    </div>
                    <Combobox id={name} name={name} value={value} onChange={onChange} options={options} className={`${FIELD_CLASS} pr-9`} />
                </div>
                {value && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-12">
                        <TierBadge modelId={value} language={language} />
                        <CapabilityChips info={infoFor(value)} language={language} />
                    </div>
                )}
            </div>
        ))}
    </div>
);

