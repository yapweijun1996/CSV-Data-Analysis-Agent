import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { shallow } from 'zustand/shallow';
import { Settings } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { Combobox } from '../ui/Combobox';
import { getTranslation } from '../../utils/localization';
import { SUPPORTED_APP_LANGUAGES } from '../../utils/localizedText';
import {
    GOOGLE_MODELS, OPENAI_MODELS, OPENROUTER_MODELS,
    DEFAULT_FALLBACK_MODEL, DEFAULT_GOOGLE_MODEL,
    DEFAULT_OPENROUTER_SIMPLE_MODEL, DEFAULT_OPENROUTER_COMPLEX_MODEL,
} from '../../config/modelDefaults';
import { DEFAULT_GATEWAY_MODEL } from '../../config/defaultGatewayConfig';
import { createProviderModel, resolveProviderApiKey, resolveProviderDisplayName } from '../../services/ai/providerConfig';
import { generateText } from 'ai';
import { ModalFrame } from '../ui/ModalFrame';
import { BUTTON_PRIMARY_CLASS, BUTTON_SECONDARY_CLASS, FIELD_CLASS, HELP_TEXT_CLASS, LABEL_CLASS } from '../ui/formStyles';
import { toast } from '../../services/ui/toastService';
import { IconGear } from '../../icons/IconGear';
import { IconBrain, IconLayers, IconSave, IconShieldCheck } from '../../icons/IconSettingsGlyphs';
import { IconSettings } from '../../icons/IconSettings';
import { IconLoadingSpinner } from '../../icons/IconLoadingSpinner';
import { usePwaLifecycle } from '../../hooks/usePwaLifecycle';
import { refreshPwaStorageEstimate } from '../../services/pwa/pwaManager';
import { AgentSkillsSection } from './AgentSkillsSection';
import { McpServersEntry, McpServersPage } from './McpServersPage';
import { loadAnthropicCatalog, getCachedAnthropicCatalog, upgradeAnthropicSelection, type AnthropicModelCatalog } from '../../services/ai/anthropicModels';
import { estimateModelInfo, type ModelInfo } from '../../services/ai/modelCapabilities';
import { getCachedProviderCatalog, loadProviderCatalog, type LiveCatalogProvider, type ProviderModelCatalog } from '../../services/ai/providerModelCatalog';
import { ApiKeyCard } from './settings/ApiKeyCard';
import { ModelConfigSection, buildModelRows } from './settings/ModelConfigSection';
import { ProviderGrid } from './settings/ProviderGrid';
import { ReasoningPicker } from './settings/ReasoningPicker';
import { RoutingSection } from './settings/RoutingSection';
import { SectionHeader } from './settings/SectionHeader';
import { SettingsTabs } from './settings/SettingsTabs';
import { UsageSection } from './settings/UsageSection';
import { CONNECTION_FIELDS, keyFieldFor, type SettingsTabId } from './settings/settingsConfig';

const languages: Settings['language'][] = SUPPORTED_APP_LANGUAGES;
const googleModels: string[] = [...GOOGLE_MODELS];
const openAIModels: string[] = [...OPENAI_MODELS];
const openRouterModels: string[] = [...OPENROUTER_MODELS];

const staticModelOptions = (provider: Settings['provider'], anthropicModels: string[]): string[] => {
    switch (provider) {
        case 'google': return googleModels;
        case 'anthropic': return anthropicModels;
        case 'openrouter': return openRouterModels;
        default: return openAIModels;
    }
};
const uniq = (ids: string[]): string[] => [...new Set(ids)];
const isLiveProvider = (provider: Settings['provider']): provider is LiveCatalogProvider =>
    provider === 'google' || provider === 'openai' || provider === 'openrouter';

export const SettingsModal: React.FC = () => {
    const { isOpen, setIsSettingsModalOpen, onSave, currentSettings } = useAppStore(state => ({
        isOpen: state.isSettingsModalOpen,
        setIsSettingsModalOpen: state.setIsSettingsModalOpen,
        onSave: state.handleSaveSettings,
        currentSettings: state.settings,
    }), shallow);
    const onClose = useCallback(() => setIsSettingsModalOpen(false), [setIsSettingsModalOpen]);

    const [settings, setSettings] = useState<Settings>(currentSettings);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'fail'>('idle');
    const [testMessage, setTestMessage] = useState<string>('');
    const [view, setView] = useState<'main' | 'mcp'>('main');
    const [tab, setTab] = useState<SettingsTabId>('basic');
    const language = settings.language;
    const pwaLifecycle = usePwaLifecycle();
    const [anthropicCatalog, setAnthropicCatalog] = useState<AnthropicModelCatalog>(() => getCachedAnthropicCatalog());
    const [anthropicLive, setAnthropicLive] = useState(false);
    const [liveCatalog, setLiveCatalog] = useState<{ provider: LiveCatalogProvider; catalog: ProviderModelCatalog } | null>(null);
    const testRunRef = useRef(0);
    const isTestingRef = useRef(false);

    useEffect(() => {
        setSettings(currentSettings);
        setView('main');
        setValidationError(null);
        setTestStatus('idle');
        setTestMessage('');
        testRunRef.current += 1;
        isTestingRef.current = false;
        if (isOpen) void refreshPwaStorageEstimate();
    }, [currentSettings, isOpen]);

    useEffect(() => {
        if (isOpen) setTab('basic');
    }, [isOpen]);

    // Anthropic: fetch the live model list (GET /v1/models) so dropdowns and defaults always track the newest release.
    const anthropicKey = (settings.anthropicApiKey ?? '').trim();
    useEffect(() => {
        if (!isOpen || settings.provider !== 'anthropic' || !anthropicKey) {
            setAnthropicLive(false);
            return;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => {
            void loadAnthropicCatalog(anthropicKey, { signal: controller.signal }).then(catalog => {
                if (!catalog || controller.signal.aborted) return;
                setAnthropicCatalog(catalog);
                setAnthropicLive(true);
                // Upgrade selections that are no longer offered, or that are older than the newest default of their role.
                setSettings(prev => prev.provider === 'anthropic' ? upgradeAnthropicSelection(prev, catalog) : prev);
            });
        }, 600);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [isOpen, settings.provider, anthropicKey]);

    // Google / OpenAI / OpenRouter: same idea. OpenRouter needs no key and also reports capabilities and pricing.
    const liveProvider = isLiveProvider(settings.provider) ? settings.provider : null;
    const liveKey = (liveProvider === 'google' ? settings.geminiApiKey
        : liveProvider === 'openai' ? settings.openAIApiKey
            : liveProvider === 'openrouter' ? settings.openRouterApiKey : '') ?? '';
    const liveKeyTrimmed = liveKey.trim();
    useEffect(() => {
        if (!isOpen || !liveProvider) {
            setLiveCatalog(null);
            return;
        }
        const cached = getCachedProviderCatalog(liveProvider);
        setLiveCatalog(cached ? { provider: liveProvider, catalog: cached } : null);
        const controller = new AbortController();
        const timer = setTimeout(() => {
            void loadProviderCatalog(liveProvider, liveKeyTrimmed, { signal: controller.signal }).then(catalog => {
                if (catalog && !controller.signal.aborted) setLiveCatalog({ provider: liveProvider, catalog });
            });
        }, 600);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [isOpen, liveProvider, liveKeyTrimmed]);

    const isDirty = useMemo(() => JSON.stringify(settings) !== JSON.stringify(currentSettings), [settings, currentSettings]);

    const storageUsageLabel = pwaLifecycle.storageUsageBytes === null
        ? getTranslation('settings_storage_usage_unavailable', language)
        : getTranslation('settings_storage_usage_value', language, {
            usage: (pwaLifecycle.storageUsageBytes / (1024 * 1024)).toFixed(1),
            quota: pwaLifecycle.storageQuotaBytes === null
                ? '—'
                : (pwaLifecycle.storageQuotaBytes / (1024 * 1024)).toFixed(0),
        });

    // Any edit that changes credentials or models invalidates an in-flight or finished test.
    const invalidateConnectionTest = () => {
        testRunRef.current += 1;
        isTestingRef.current = false;
        setTestStatus('idle');
        setTestMessage('');
    };

    const handleTestConnection = async () => {
        if (isTestingRef.current) return; // block duplicate submissions
        const apiKey = settings.provider === 'default'
            ? 'configured' // the default gateway key is bundled — never blank
            : resolveProviderApiKey(settings).trim();
        if (!apiKey) {
            setTestStatus('fail');
            setTestMessage(getTranslation('settings_api_key_required_error', language, {
                provider: resolveProviderDisplayName(settings.provider),
            }));
            return;
        }

        const runId = ++testRunRef.current;
        isTestingRef.current = true;
        const testModelId = settings.provider === 'default' ? DEFAULT_GATEWAY_MODEL : settings.simpleModel;
        setTestStatus('testing');
        setTestMessage('');
        try {
            const { model } = createProviderModel(
                settings,
                testModelId,
                { requireDataConsent: false },
            );
            const result = await generateText({
                model,
                messages: [{ role: 'user', content: 'Reply with exactly: OK' }],
            });
            if (runId !== testRunRef.current) return;
            if (result.text) {
                setTestStatus('success');
                setTestMessage(getTranslation('settings_test_connection_success', language, { model: testModelId }));
            } else {
                throw new Error('Empty response');
            }
        } catch (err) {
            if (runId !== testRunRef.current) return;
            setTestStatus('fail');
            const errorMsg = err instanceof Error ? err.message : String(err);
            setTestMessage(getTranslation('settings_test_connection_fail', language, { error: errorMsg }));
        } finally {
            if (runId === testRunRef.current) isTestingRef.current = false;
        }
    };

    if (!isOpen) {
        return null;
    }

    const handleSave = () => {
        if (settings.provider !== 'default') {
            const activeApiKey = resolveProviderApiKey(settings).trim();
            if (!activeApiKey) {
                setValidationError(getTranslation('settings_api_key_required_error', language, {
                    provider: resolveProviderDisplayName(settings.provider),
                }));
                setTab('basic');
                return;
            }
        }
        onSave(settings);
        setValidationError(null);
        toast.success(getTranslation('settings_saved', language));
        onClose();
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (CONNECTION_FIELDS.has(name)) invalidateConnectionTest();
        setValidationError(null);
        setSettings(prev => ({ ...prev, [name]: value }));
    };

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setValidationError(null);
        setSettings(prev => ({ ...prev, [name]: checked }));
    };

    const handleReasoningChange = (level: NonNullable<Settings['reasoningEffort']>) => {
        setSettings(prev => ({ ...prev, reasoningEffort: level }));
    };

    const handleProviderChange = (provider: Settings['provider']) => {
        if (provider !== settings.provider) invalidateConnectionTest();
        setValidationError(null);
        setSettings(prev => {
            if (provider === 'google') {
                return {
                    ...prev,
                    provider,
                    simpleModel: DEFAULT_GOOGLE_MODEL,
                    complexModel: DEFAULT_GOOGLE_MODEL,
                    fallbackModel: DEFAULT_FALLBACK_MODEL.google,
                };
            }
            if (provider === 'anthropic') {
                return {
                    ...prev,
                    provider,
                    simpleModel: anthropicCatalog.defaults.simple,
                    complexModel: anthropicCatalog.defaults.complex,
                    fallbackModel: anthropicCatalog.defaults.fallback,
                };
            }
            if (provider === 'openrouter') {
                return {
                    ...prev,
                    provider,
                    simpleModel: DEFAULT_OPENROUTER_SIMPLE_MODEL,
                    complexModel: DEFAULT_OPENROUTER_COMPLEX_MODEL,
                    fallbackModel: DEFAULT_FALLBACK_MODEL.openrouter,
                };
            }
            if (provider === 'openai') {
                return {
                    ...prev,
                    provider,
                    simpleModel: 'gpt-5-mini',
                    complexModel: 'gpt-5.2',
                    fallbackModel: DEFAULT_FALLBACK_MODEL.openai,
                };
            }
            // 'default' — model is fixed server-side, not user-selectable.
            return {
                ...prev,
                provider,
                simpleModel: DEFAULT_GATEWAY_MODEL,
                complexModel: DEFAULT_GATEWAY_MODEL,
                fallbackModel: undefined,
            };
        });
    };

    const activeKeyField = keyFieldFor(settings.provider);
    const activeKeyValue = activeKeyField ? (settings[activeKeyField.keyName] ?? '') : '';
    const isTesting = testStatus === 'testing';
    const providerName = resolveProviderDisplayName(settings.provider);

    // Saved immediately (not a draft edit): removes the key and, if that provider was active, falls back to the keyless Default.
    const handleDeleteKey = () => {
        if (!activeKeyField) return;
        const { keyName } = activeKeyField;
        const deletedProvider = settings.provider;
        const withoutKey = (s: Settings): Settings => {
            const cleared: Settings = { ...s, [keyName]: '' };
            return s.provider === deletedProvider
                ? { ...cleared, provider: 'default', simpleModel: DEFAULT_GATEWAY_MODEL, complexModel: DEFAULT_GATEWAY_MODEL, fallbackModel: undefined }
                : cleared;
        };
        onSave(withoutKey(currentSettings));
        setSettings(prev => withoutKey(prev));
        invalidateConnectionTest();
        toast.success(getTranslation('settings_delete_key_done', language));
    };

    const modelOptions = (() => {
        const base = staticModelOptions(settings.provider, anthropicCatalog.models);
        const live = liveCatalog && liveCatalog.provider === settings.provider ? liveCatalog.catalog.models : null;
        if (!live) return base;
        return settings.provider === 'openrouter' ? uniq([...base, ...live]) : live;
    })();
    const liveModelCount = settings.provider === 'anthropic'
        ? (anthropicLive ? anthropicCatalog.models.length : 0)
        : liveCatalog && liveCatalog.provider === settings.provider ? liveCatalog.catalog.models.length : 0;
    const infoFor = (modelId: string): ModelInfo =>
        (liveCatalog && liveCatalog.provider === settings.provider ? liveCatalog.catalog.info[modelId] : undefined) ?? estimateModelInfo(modelId);

    const modelRows = buildModelRows(settings, DEFAULT_FALLBACK_MODEL[settings.provider] || '');
    const isDefaultProvider = settings.provider === 'default';
    const reasoningModels = isDefaultProvider
        ? [{ id: DEFAULT_GATEWAY_MODEL, info: undefined }]
        : [settings.complexModel, settings.simpleModel].filter(Boolean).map(id => ({ id, info: infoFor(id) }));

    const footer = view === 'mcp' ? (
        <div className="flex justify-end">
            <button type="button" onClick={() => setView('main')} className={BUTTON_PRIMARY_CLASS}>
                {getTranslation('mcp_done', language)}
            </button>
        </div>
    ) : (
        <div className="flex items-center justify-between gap-3">
            {isDirty ? (
                <p role="status" className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-warning-700">
                    <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-warning-500" />
                    <span className="truncate">{getTranslation('settings_unsaved_changes', language)}</span>
                </p>
            ) : (
                <p className="hidden min-w-0 items-center gap-2 text-[13px] text-slate-500 sm:flex">
                    <IconShieldCheck className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{getTranslation('settings_footer_storage', language)}</span>
                </p>
            )}
            <div className="ml-auto flex shrink-0 gap-3">
                <button type="button" onClick={onClose} className={BUTTON_SECONDARY_CLASS}>
                    {getTranslation('settings_cancel', language)}
                </button>
                <button type="button" onClick={handleSave} disabled={isTesting} className={BUTTON_PRIMARY_CLASS}>
                    <IconSave className="h-4 w-4" aria-hidden="true" />
                    {getTranslation('settings_save', language)}
                </button>
            </div>
        </div>
    );

    return (
        <ModalFrame
            isOpen={isOpen}
            onClose={onClose}
            titleId="settings-dialog-title"
            title={getTranslation('settings_title', language)}
            subtitle={<span id="settings-dialog-subtitle">{getTranslation('settings_subtitle', language)}</span>}
            describedById="settings-dialog-subtitle"
            icon={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-600 text-white"><IconGear className="h-6 w-6" /></span>}
            closeLabel={getTranslation('settings_close', language)}
            maxWidthClass={view === 'mcp' ? 'max-w-2xl' : 'max-w-4xl'}
            fullScreenOnMobile
            bodyClassName="thin-scrollbar px-4 py-4 sm:px-6 sm:py-5"
            fixedTop={view === 'main' ? <SettingsTabs active={tab} onChange={setTab} language={language} /> : undefined}
            footer={footer}
        >
            {view === 'mcp' ? <McpServersPage language={language} onBack={() => setView('main')} /> : (
                <div role="tabpanel" id={`settings-panel-${tab}`} aria-labelledby={`settings-tab-${tab}`} className="space-y-6">
                    {tab === 'basic' && (
                        <>
                            <section aria-labelledby="settings-provider-heading" className="space-y-3">
                                <SectionHeader
                                    id="settings-provider-heading"
                                    icon={<IconLayers className="h-5 w-5" />}
                                    title={getTranslation('settings_ai_provider', language)}
                                    description={getTranslation('settings_provider_subtitle', language)}
                                />
                                <ProviderGrid value={settings.provider} onChange={handleProviderChange} language={language} />
                                {isDefaultProvider && (
                                    <p className={`${HELP_TEXT_CLASS} rounded-lg border border-slate-200 bg-slate-50 px-3 py-2`}>
                                        {getTranslation('settings_ai_provider_default_hint', language, { model: DEFAULT_GATEWAY_MODEL })}
                                    </p>
                                )}
                            </section>

                            <ApiKeyCard
                                provider={settings.provider}
                                keyField={activeKeyField}
                                keyValue={activeKeyValue}
                                language={language}
                                validationError={validationError}
                                testStatus={testStatus}
                                testMessage={testMessage}
                                onKeyChange={handleInputChange}
                                onTest={handleTestConnection}
                                onDeleteKey={handleDeleteKey}
                            />

                            {!isDefaultProvider && (
                                <section aria-labelledby="settings-models-heading" className="space-y-3">
                                    <SectionHeader
                                        id="settings-models-heading"
                                        icon={<IconSettings className="h-5 w-5" />}
                                        title={getTranslation('settings_section_models', language)}
                                        description={getTranslation('settings_model_config_subtitle', language)}
                                    />
                                    <ModelConfigSection rows={modelRows} options={modelOptions} infoFor={infoFor} language={language} onChange={handleInputChange} />
                                    <p className={HELP_TEXT_CLASS}>
                                        {liveModelCount > 0
                                            ? getTranslation('settings_model_list_live', language, { provider: providerName, count: liveModelCount })
                                            : getTranslation('settings_model_list_static', language)}
                                    </p>
                                </section>
                            )}

                            <section aria-labelledby="settings-reasoning-heading" className="space-y-3">
                                <SectionHeader
                                    id="settings-reasoning-heading"
                                    icon={<IconBrain className="h-5 w-5" />}
                                    title={getTranslation('settings_reasoning_effort', language)}
                                    description={getTranslation('settings_reasoning_subtitle', language)}
                                />
                                <ReasoningPicker
                                    value={settings.reasoningEffort ?? 'medium'}
                                    language={language}
                                    models={reasoningModels}
                                    onChange={handleReasoningChange}
                                    labelledBy="settings-reasoning-heading"
                                />
                            </section>
                        </>
                    )}

                    {tab === 'routing' && (
                        <RoutingSection rows={modelRows} infoFor={infoFor} language={language} showModels={!isDefaultProvider} />
                    )}

                    {tab === 'advanced' && (
                        <>
                            <section aria-labelledby="settings-general-heading" className="space-y-4">
                                <SectionHeader
                                    id="settings-general-heading"
                                    icon={<IconGear className="h-5 w-5" />}
                                    title={getTranslation('settings_section_general', language)}
                                />
                                <div className="space-y-1">
                                    <label htmlFor="language" className={LABEL_CLASS}>
                                        {getTranslation('settings_agent_language', language)}
                                    </label>
                                    <Combobox
                                        id="language"
                                        name="language"
                                        value={settings.language}
                                        onChange={handleInputChange}
                                        options={languages}
                                        className={`${FIELD_CLASS} pr-9`}
                                    />
                                    <p className={HELP_TEXT_CLASS}>{getTranslation('settings_agent_language_hint', language)}</p>
                                </div>

                                <div className="flex items-start gap-3">
                                    <input
                                        id="autoConfirmGoal"
                                        name="autoConfirmGoal"
                                        type="checkbox"
                                        checked={settings.autoConfirmGoal}
                                        onChange={handleCheckboxChange}
                                        className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-accent-600 focus:ring-accent-600"
                                    />
                                    <div className="space-y-1">
                                        <label htmlFor="autoConfirmGoal" className={LABEL_CLASS}>
                                            {getTranslation('settings_auto_confirm_goal', language)}
                                        </label>
                                        <p className={HELP_TEXT_CLASS}>{getTranslation('settings_auto_confirm_goal_hint', language)}</p>
                                    </div>
                                </div>
                            </section>

                            <AgentSkillsSection language={language} />
                            <McpServersEntry language={language} onOpen={() => setView('mcp')} />
                        </>
                    )}

                    {tab === 'usage' && (
                        <UsageSection
                            language={language}
                            storageUsageBytes={pwaLifecycle.storageUsageBytes}
                            storageQuotaBytes={pwaLifecycle.storageQuotaBytes}
                            storageUsageLabel={storageUsageLabel}
                        />
                    )}
                </div>
            )}
        </ModalFrame>
    );
};
