import React from 'react';
import type { Settings } from '../../../types';
import { getTranslation } from '../../../utils/localization';
import { reasoningSupport, type ModelInfo } from '../../../services/ai/modelCapabilities';
import { IconAlertCircle, IconCheckCircle } from '../../../icons/IconSettingsGlyphs';
import { REASONING_LEVELS } from './settingsConfig';

type Level = NonNullable<Settings['reasoningEffort']>;

interface ReasoningPickerProps {
    value: Level;
    language: string;
    /** Models the depth will be applied to, in priority order (analysis model first). */
    models: { id: string; info: ModelInfo | undefined }[];
    onChange: (level: Level) => void;
    labelledBy: string;
}

/** Segmented control for thinking depth, with a one-line explanation and a model-compatibility hint. */
export const ReasoningPicker: React.FC<ReasoningPickerProps> = ({ value, language, models, onChange, labelledBy }) => {
    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const next = REASONING_LEVELS[(index + step + REASONING_LEVELS.length) % REASONING_LEVELS.length];
        onChange(next);
        document.getElementById(`reasoning-level-${next}`)?.focus();
    };

    // Compatibility: warn about the first model known not to reason; otherwise confirm when the analysis model does.
    let hint: { tone: 'ok' | 'warn' | 'neutral'; text: string } | null = null;
    if (value !== 'off' && models.length > 0) {
        const unsupported = models.find(m => reasoningSupport(m.info) === 'no');
        if (unsupported) {
            hint = { tone: 'warn', text: getTranslation('settings_reasoning_compat_no', language, { model: unsupported.id }) };
        } else if (reasoningSupport(models[0].info) === 'yes') {
            hint = { tone: 'ok', text: getTranslation('settings_reasoning_compat_yes', language, { model: models[0].id }) };
        } else {
            hint = { tone: 'neutral', text: getTranslation('settings_reasoning_compat_unknown', language, { model: models[0].id }) };
        }
    }

    return (
        <div className="space-y-2.5">
            <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-5 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
                {REASONING_LEVELS.map((level, index) => {
                    const selected = level === value;
                    return (
                        <button
                            key={level}
                            id={`reasoning-level-${level}`}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            tabIndex={selected ? 0 : -1}
                            onClick={() => onChange(level)}
                            onKeyDown={event => handleKeyDown(event, index)}
                            className={`min-h-[44px] rounded-lg px-1 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                                selected ? 'bg-white text-accent-700 shadow-sm ring-1 ring-accent-300' : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                            }`}
                        >
                            {getTranslation(`settings_reasoning_effort_${level}`, language)}
                        </button>
                    );
                })}
            </div>
            <p className="text-[13px] leading-5 text-slate-600">
                <span className="font-semibold text-slate-800">{getTranslation(`settings_reasoning_effort_${value}`, language)}</span>
                {' · '}
                {getTranslation(`settings_reasoning_desc_${value}`, language)}
            </p>
            {hint && (
                <p className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[13px] leading-5 ${
                    hint.tone === 'warn' ? 'border-warning-200 bg-warning-50 text-warning-800'
                        : hint.tone === 'ok' ? 'border-success-200 bg-success-50 text-success-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}>
                    {hint.tone === 'ok' ? <IconCheckCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                    {hint.text}
                </p>
            )}
        </div>
    );
};
