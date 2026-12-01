import React from 'react';
import { getTranslation } from '../../../utils/localization';
import { IconDatabase } from '../../../icons/IconSettingsGlyphs';
import { LocalDataSection } from './LocalDataSection';
import { SectionHeader } from './SectionHeader';

interface UsageSectionProps {
    language: string;
    storageUsageBytes: number | null;
    storageQuotaBytes: number | null;
    storageUsageLabel: string;
}

/** Real browser-storage usage vs quota, an honest billing note, and the local-data danger zone. */
export const UsageSection: React.FC<UsageSectionProps> = ({ language, storageUsageBytes, storageQuotaBytes, storageUsageLabel }) => {
    const ratio = storageUsageBytes !== null && storageQuotaBytes ? Math.min(1, storageUsageBytes / storageQuotaBytes) : null;
    return (
        <div className="space-y-6">
            <section aria-labelledby="settings-usage-storage-heading" className="space-y-3">
                <SectionHeader
                    id="settings-usage-storage-heading"
                    icon={<IconDatabase className="h-5 w-5" />}
                    title={getTranslation('settings_usage_storage_title', language)}
                    description={getTranslation('settings_usage_storage_note', language)}
                />
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-medium text-slate-800">{storageUsageLabel}</p>
                    {ratio !== null && (
                        <div
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(ratio * 100)}
                            aria-label={getTranslation('settings_usage_storage_title', language)}
                            className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
                        >
                            <div className="h-full rounded-full bg-accent-500" style={{ width: `${Math.max(2, ratio * 100)}%` }} />
                        </div>
                    )}
                </div>
            </section>

            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] leading-6 text-slate-700">
                {getTranslation('settings_usage_billing_note', language)}
            </p>

            <LocalDataSection language={language} />
        </div>
    );
};
