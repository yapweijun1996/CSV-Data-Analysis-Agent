import React, { useState } from 'react';
import type { Settings } from '../../../types';
import { getTranslation } from '../../../utils/localization';
import { resolveProviderDisplayName } from '../../../services/ai/providerConfig';
import { toast } from '../../../services/ui/toastService';
import { FIELD_CLASS, FIELD_ERROR_CLASS } from '../../ui/formStyles';
import { IconLoadingSpinner } from '../../../icons/IconLoadingSpinner';
import {
    IconAlertCircle, IconCheckCircle, IconCopy, IconExternalLink, IconEye, IconEyeOff, IconKey, IconLink, IconShieldCheck, IconTrash,
} from '../../../icons/IconSettingsGlyphs';
import type { ByokKeyField } from './settingsConfig';

export type ConnectionStatus = 'idle' | 'testing' | 'success' | 'fail';

interface ApiKeyCardProps {
    provider: Settings['provider'];
    keyField: ByokKeyField | null;
    keyValue: string;
    language: string;
    validationError: string | null;
    testStatus: ConnectionStatus;
    testMessage: string;
    onKeyChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    onTest: () => void;
    /** Removes the saved key (and falls back to the Default provider if this one is active). */
    onDeleteKey: () => void;
}

const SMALL_BUTTON = 'inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:opacity-50';

/** API key field + connection status row + security note, all in one card. */
export const ApiKeyCard: React.FC<ApiKeyCardProps> = ({
    provider, keyField, keyValue, language, validationError, testStatus, testMessage, onKeyChange, onTest, onDeleteKey,
}) => {
    const [showKey, setShowKey] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const providerName = resolveProviderDisplayName(provider);
    const hasKey = keyValue.trim().length > 0;
    const isTesting = testStatus === 'testing';

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(keyValue);
            toast.success(getTranslation('settings_api_key_copied', language));
        } catch {
            // Clipboard can be blocked (insecure context / permissions); the key stays visible via the toggle.
        }
    };

    let tone = 'border-slate-200 bg-slate-50 text-slate-700';
    let StatusIcon = IconAlertCircle;
    let title = getTranslation('settings_key_status_unverified', language);
    let detail = getTranslation('settings_key_status_unverified_detail', language);
    if (!keyField) {
        tone = 'border-slate-200 bg-slate-50 text-slate-700';
        StatusIcon = IconShieldCheck;
        title = getTranslation('settings_ai_provider_default_label', language);
        detail = getTranslation('settings_key_status_default', language);
    } else if (testStatus === 'success') {
        tone = 'border-success-200 bg-success-50 text-success-800';
        StatusIcon = IconCheckCircle;
        title = getTranslation('settings_test_connection_ok', language);
        detail = getTranslation('settings_key_status_verified_now', language);
    } else if (testStatus === 'fail') {
        tone = 'border-danger-200 bg-danger-50 text-danger-800';
        title = getTranslation('settings_test_connection_failed_badge', language);
        detail = '';
    } else if (isTesting) {
        title = getTranslation('settings_key_status_testing', language);
        detail = '';
    } else if (!hasKey) {
        title = getTranslation('settings_key_status_none', language);
        detail = '';
    }

    return (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            {keyField && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <label htmlFor={keyField.keyName} className="flex items-center gap-2 text-base font-semibold text-slate-900">
                            <IconKey className="h-5 w-5 text-accent-600" aria-hidden="true" />
                            {getTranslation(keyField.labelKey, language)}
                        </label>
                        <a href={keyField.linkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-600 hover:underline">
                            {getTranslation('settings_get_key_from', language, { provider: keyField.linkLabel })}
                            <IconExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                    </div>
                    <div className="flex items-stretch gap-2">
                        <div className="relative min-w-0 flex-1">
                            <input
                                type={showKey ? 'text' : 'password'}
                                id={keyField.keyName}
                                name={keyField.keyName}
                                value={keyValue}
                                onChange={event => { setConfirmingDelete(false); onKeyChange(event); }}
                                autoComplete="off"
                                spellCheck={false}
                                aria-invalid={validationError ? 'true' : 'false'}
                                className={`${FIELD_CLASS} pr-12 ${validationError ? FIELD_ERROR_CLASS : ''}`}
                                placeholder={getTranslation(keyField.placeholderKey, language)}
                            />
                            <button
                                type="button"
                                onClick={() => setShowKey(prev => !prev)}
                                aria-pressed={showKey}
                                aria-label={getTranslation(showKey ? 'settings_hide_api_key' : 'settings_show_api_key', language)}
                                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                            >
                                {showKey ? <IconEyeOff className="h-5 w-5" /> : <IconEye className="h-5 w-5" />}
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => void handleCopy()}
                            disabled={!hasKey}
                            aria-label={getTranslation('settings_copy_api_key', language)}
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 shadow-sm transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <IconCopy className="h-5 w-5" />
                        </button>
                    </div>
                </>
            )}

            <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2.5 ${tone}`}>
                <StatusIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1 basis-40" role={testStatus === 'success' ? 'status' : undefined}>
                    <p className="text-sm font-semibold">{title}</p>
                    {detail && <p className="text-[13px] leading-5 opacity-80">{detail}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        onClick={onTest}
                        disabled={isTesting}
                        aria-busy={isTesting}
                        className={`${SMALL_BUTTON} border-slate-300 bg-white text-slate-800 hover:bg-slate-100`}
                    >
                        {isTesting ? <IconLoadingSpinner className="h-4 w-4" /> : <IconLink className="h-4 w-4" aria-hidden="true" />}
                        {getTranslation(isTesting ? 'settings_test_connection_testing' : 'settings_test_connection', language)}
                    </button>
                    {keyField && (
                        <button
                            type="button"
                            onClick={() => setConfirmingDelete(true)}
                            disabled={!hasKey}
                            className={`${SMALL_BUTTON} border-slate-300 bg-white text-danger-700 hover:bg-danger-50`}
                        >
                            <IconTrash className="h-4 w-4" aria-hidden="true" />
                            {getTranslation('settings_delete_key', language)}
                        </button>
                    )}
                </div>
            </div>

            {confirmingDelete && keyField && (
                <div role="alertdialog" aria-label={getTranslation('settings_delete_key', language)} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5">
                    <p className="min-w-0 flex-1 basis-56 text-[13px] leading-5 text-danger-800">
                        {getTranslation('settings_delete_key_confirm', language, { provider: providerName })}
                    </p>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => setConfirmingDelete(false)} className={`${SMALL_BUTTON} border-slate-300 bg-white text-slate-800 hover:bg-slate-100`}>
                            {getTranslation('settings_cancel', language)}
                        </button>
                        <button
                            type="button"
                            onClick={() => { setConfirmingDelete(false); onDeleteKey(); }}
                            className={`${SMALL_BUTTON} border-danger-700 bg-danger-700 text-white hover:bg-danger-800`}
                        >
                            {getTranslation('settings_delete_key_action', language)}
                        </button>
                    </div>
                </div>
            )}

            {testMessage && (
                <p
                    role={testStatus === 'fail' ? 'alert' : 'status'}
                    className={`break-words rounded-lg border px-3 py-2 text-[13px] ${
                        testStatus === 'success'
                            ? 'border-success-200 bg-success-50 text-success-700'
                            : 'border-danger-200 bg-danger-50 text-danger-700'
                    }`}
                >
                    {testMessage}
                </p>
            )}
            {validationError && (
                <p role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-[13px] text-danger-700">
                    {validationError}
                </p>
            )}

            {keyField && (
                <p className="flex items-start gap-2 text-[13px] leading-5 text-slate-500">
                    <IconShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    {getTranslation('settings_key_security_note', language, { provider: providerName })}
                </p>
            )}
        </div>
    );
};
