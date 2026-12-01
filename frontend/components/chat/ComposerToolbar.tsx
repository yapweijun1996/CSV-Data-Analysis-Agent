import React, { useEffect, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { chatIconButton, chatSelect } from './chatControlStyles';
import { getTranslation } from '../../utils/localization';
import { GOOGLE_MODELS, OPENAI_MODELS, OPENROUTER_MODELS } from '../../config/modelDefaults';
import { getCachedAnthropicCatalog, loadAnthropicCatalog, upgradeAnthropicSelection } from '../../services/ai/anthropicModels';
import { DEFAULT_GATEWAY_MODEL } from '../../config/defaultGatewayConfig';
import type { Settings } from '../../types';

// Reasoning is always on here; 'off' stays available only in Settings.
const EFFORT_LEVELS: NonNullable<Settings['reasoningEffort']>[] = ['low', 'medium', 'high', 'xhigh'];

const selectClass = chatSelect;

interface ComposerToolbarProps {
    language: string;
    disabled?: boolean;
    onAddMention: () => void;
}

/** Controls row under the composer textarea: + on the left, model + reasoning level below. */
export const ComposerToolbar: React.FC<ComposerToolbarProps> = ({ language, disabled, onAddMention }) => {
    const settings = useAppStore(state => state.settings);
    const save = useAppStore(state => state.handleSaveSettings);
    const [anthropicCatalog, setAnthropicCatalog] = useState(() => getCachedAnthropicCatalog());
    const anthropicKey = (settings.anthropicApiKey ?? '').trim();
    const isAnthropic = settings.provider === 'anthropic';
    // Keep the composer picker on the same live list/defaults as Settings, upgrading stored legacy models.
    useEffect(() => {
        if (!isAnthropic || !anthropicKey) return;
        const controller = new AbortController();
        void loadAnthropicCatalog(anthropicKey, { signal: controller.signal }).then(catalog => {
            if (!catalog || controller.signal.aborted) return;
            setAnthropicCatalog(catalog);
            const latest = useAppStore.getState().settings;
            const upgraded = upgradeAnthropicSelection(latest, catalog);
            if (latest.provider === 'anthropic' && upgraded !== latest) void save(upgraded);
        });
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAnthropic, anthropicKey]);
    const effort = settings.reasoningEffort ?? 'medium';
    const isDefaultGateway = settings.provider === 'default';
    const models: string[] = isDefaultGateway
        ? [DEFAULT_GATEWAY_MODEL]
        : [...({ google: GOOGLE_MODELS, anthropic: anthropicCatalog.models, openrouter: OPENROUTER_MODELS }[settings.provider as string] ?? OPENAI_MODELS)];
    const currentModel = isDefaultGateway ? DEFAULT_GATEWAY_MODEL : settings.simpleModel;
    const modelOptions = models.includes(currentModel) ? models : [currentModel, ...models];

    const update = (patch: Partial<Settings>) => { void save({ ...settings, ...patch }); };

    return (
        <div className="flex min-w-0 flex-1 items-center gap-1.5" data-testid="composer-toolbar">
            <button
                type="button"
                onClick={onAddMention}
                disabled={disabled}
                title="Reference an analysis card (@)"
                aria-label="Reference an analysis card"
                className={`${chatIconButton} text-lg`}
            >+</button>
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
                <select
                    aria-label="Model"
                    value={currentModel}
                    disabled={disabled || isDefaultGateway}
                    onChange={e => update({ simpleModel: e.target.value })}
                    className={`${selectClass} min-w-0 flex-1 truncate`}
                >
                    {modelOptions.map(model => <option key={model} value={model}>{model}</option>)}
                </select>
                <select
                    aria-label={getTranslation('settings_reasoning_effort', language)}
                    value={effort}
                    disabled={disabled}
                    onChange={e => update({ reasoningEffort: e.target.value as Settings['reasoningEffort'] })}
                    className={`${selectClass} w-28 flex-shrink-0`}
                >
                    {(effort === 'off' ? ['off' as const, ...EFFORT_LEVELS] : EFFORT_LEVELS).map(level => (
                        <option key={level} value={level}>{getTranslation(`settings_reasoning_effort_${level}`, language)}</option>
                    ))}
                </select>
            </span>
        </div>
    );
};
