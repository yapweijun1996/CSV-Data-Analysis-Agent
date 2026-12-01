import React from 'react';
import { getTranslation } from '../../../utils/localization';
import { SETTINGS_TABS, type SettingsTabId } from './settingsConfig';

interface SettingsTabsProps {
    active: SettingsTabId;
    onChange: (tab: SettingsTabId) => void;
    language: string;
}

/** Category navigation that keeps the long settings form short: one section visible at a time. */
export const SettingsTabs: React.FC<SettingsTabsProps> = ({ active, onChange, language }) => {
    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const next = SETTINGS_TABS[(index + step + SETTINGS_TABS.length) % SETTINGS_TABS.length];
        onChange(next.id);
        document.getElementById(`settings-tab-${next.id}`)?.focus();
    };
    return (
        <div
            role="tablist"
            aria-label={getTranslation('settings_tablist_label', language)}
            className="thin-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 px-3 sm:px-6"
        >
            {SETTINGS_TABS.map(({ id, labelKey, Icon }, index) => {
                const selected = id === active;
                return (
                    <button
                        key={id}
                        id={`settings-tab-${id}`}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={`settings-panel-${id}`}
                        tabIndex={selected ? 0 : -1}
                        data-dialog-initial-focus={selected ? true : undefined}
                        onClick={() => onChange(id)}
                        onKeyDown={event => handleKeyDown(event, index)}
                        className={`-mb-px flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap border-b-2 px-2 py-2 text-[13px] font-semibold sm:px-3 sm:text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                            selected
                                ? 'border-accent-600 text-accent-700'
                                : 'border-transparent text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Icon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
                        <span>{getTranslation(labelKey, language)}</span>
                    </button>
                );
            })}
        </div>
    );
};
