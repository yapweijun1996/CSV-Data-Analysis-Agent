import React from 'react';
import type { Settings } from '../../../types';
import {
    IconProviderAnthropic, IconProviderDefault, IconProviderGoogle, IconProviderOpenAI, IconProviderOpenRouter,
} from '../../../icons/IconProviders';
import { IconLayers, IconRoute, IconSliders, IconUsageChart } from '../../../icons/IconSettingsGlyphs';

export type ByokProvider = Exclude<Settings['provider'], 'default'>;
export type SvgIcon = React.FC<React.SVGProps<SVGSVGElement>>;

export interface ByokKeyField {
    keyName: 'geminiApiKey' | 'openAIApiKey' | 'anthropicApiKey' | 'openRouterApiKey';
    labelKey: string;
    placeholderKey: string;
    linkLabel: string;
    linkUrl: string;
}

// One entry per BYOK provider: which Settings field stores its key and where users get one.
export const BYOK_KEY_FIELDS: Record<ByokProvider, ByokKeyField> = {
    google: { keyName: 'geminiApiKey', labelKey: 'settings_gemini_api_key', placeholderKey: 'settings_enter_api_key', linkLabel: 'Google AI Studio', linkUrl: 'https://aistudio.google.com/app/apikey' },
    openai: { keyName: 'openAIApiKey', labelKey: 'settings_openai_api_key', placeholderKey: 'settings_enter_openai_api_key', linkLabel: 'OpenAI Platform', linkUrl: 'https://platform.openai.com/api-keys' },
    anthropic: { keyName: 'anthropicApiKey', labelKey: 'settings_anthropic_api_key', placeholderKey: 'settings_enter_anthropic_api_key', linkLabel: 'Anthropic Console', linkUrl: 'https://console.anthropic.com/settings/keys' },
    openrouter: { keyName: 'openRouterApiKey', labelKey: 'settings_openrouter_api_key', placeholderKey: 'settings_enter_openrouter_api_key', linkLabel: 'OpenRouter', linkUrl: 'https://openrouter.ai/keys' },
};

export const PROVIDER_BUTTONS: { id: Settings['provider']; label: string | null; Icon: SvgIcon }[] = [
    { id: 'default', label: null, Icon: IconProviderDefault },
    { id: 'google', label: 'Google Gemini', Icon: IconProviderGoogle },
    { id: 'openai', label: 'OpenAI', Icon: IconProviderOpenAI },
    { id: 'anthropic', label: 'Anthropic', Icon: IconProviderAnthropic },
    { id: 'openrouter', label: 'OpenRouter', Icon: IconProviderOpenRouter },
];

// Fields that change which credentials/model a connection test would use; editing one makes an earlier result stale.
export const CONNECTION_FIELDS = new Set(['geminiApiKey', 'openAIApiKey', 'anthropicApiKey', 'openRouterApiKey', 'simpleModel', 'complexModel', 'fallbackModel']);

export const REASONING_LEVELS: NonNullable<Settings['reasoningEffort']>[] = ['off', 'low', 'medium', 'high', 'xhigh'];

export type SettingsTabId = 'basic' | 'routing' | 'advanced' | 'usage';
export const SETTINGS_TABS: { id: SettingsTabId; labelKey: string; Icon: SvgIcon }[] = [
    { id: 'basic', labelKey: 'settings_tab_basic', Icon: IconLayers },
    { id: 'routing', labelKey: 'settings_tab_routing', Icon: IconRoute },
    { id: 'advanced', labelKey: 'settings_tab_advanced', Icon: IconSliders },
    { id: 'usage', labelKey: 'settings_tab_usage', Icon: IconUsageChart },
];

export const keyFieldFor = (provider: Settings['provider']): ByokKeyField | null =>
    provider === 'default' ? null : BYOK_KEY_FIELDS[provider];
