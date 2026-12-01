import React, { useState } from 'react';
import { getTranslation } from '../../../utils/localization';
import { clearAllLocalBrowserData } from '../../../services/storageService';
import type { IncompleteLocalDataStore } from '../../../services/storageService';

interface LocalDataSectionProps {
    language: string;
}

/** Danger zone: wipe every locally stored dataset, report and setting after an explicit confirmation. */
export const LocalDataSection: React.FC<LocalDataSectionProps> = ({ language }) => {
    const [showClearConfirmation, setShowClearConfirmation] = useState(false);
    const [isClearing, setIsClearing] = useState(false);
    const [clearError, setClearError] = useState(false);
    const [incompleteStores, setIncompleteStores] = useState<IncompleteLocalDataStore[]>([]);

    const handleClear = async () => {
        setIsClearing(true);
        setClearError(false);
        setIncompleteStores([]);
        try {
            const result = await clearAllLocalBrowserData();
            if (result.incompleteStores.length > 0) {
                setIncompleteStores(result.incompleteStores);
                setClearError(true);
                setIsClearing(false);
                return;
            }
            window.location.reload();
        } catch {
            setClearError(true);
            setIsClearing(false);
        }
    };

    return (
        <section className="rounded-card border border-danger-200 bg-danger-50 p-4">
            <h3 className="text-base font-semibold text-slate-950">{getTranslation('settings_local_data_title', language)}</h3>
            <p className="mt-2 text-[13px] leading-5 text-slate-700">{getTranslation('settings_local_data_detail', language)}</p>
            {!showClearConfirmation ? (
                <button
                    type="button"
                    onClick={() => { setShowClearConfirmation(true); setClearError(false); }}
                    className="mt-3 min-h-[44px] rounded-lg border border-danger-300 bg-white px-3 py-2 text-sm font-semibold text-danger-700 hover:bg-danger-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger-500"
                >
                    {getTranslation('settings_clear_local_data', language)}
                </button>
            ) : (
                <div className="mt-3 rounded-lg border border-danger-300 bg-white p-3">
                    <p className="text-sm leading-6 text-danger-900">{getTranslation('settings_clear_local_data_confirm', language)}</p>
                    {clearError && (
                        <p role="alert" className="mt-2 text-sm font-medium text-danger-800">
                            {getTranslation('settings_clear_local_data_error', language)}
                            {incompleteStores.length > 0 && (
                                <> {getTranslation('settings_clear_local_data_incomplete_stores', language, {
                                    stores: incompleteStores.map(store => getTranslation(`settings_clear_local_data_store_${store}`, language)).join(', '),
                                })}</>
                            )}
                        </p>
                    )}
                    <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => setShowClearConfirmation(false)}
                            disabled={isClearing}
                            className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                            {getTranslation('settings_clear_local_data_cancel', language)}
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleClear()}
                            disabled={isClearing}
                            className="min-h-[44px] rounded-lg bg-danger-700 px-3 py-2 text-sm font-semibold text-white hover:bg-danger-800 disabled:opacity-60"
                        >
                            {isClearing
                                ? getTranslation('settings_clear_local_data_clearing', language)
                                : getTranslation('settings_clear_local_data_action', language)}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
};
