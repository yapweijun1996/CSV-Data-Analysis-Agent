import React from 'react';
import type { Settings } from '../../../types';
import { getTranslation } from '../../../utils/localization';
import { IconCheck } from '../../../icons/IconCheck';
import { PROVIDER_BUTTONS } from './settingsConfig';

interface ProviderGridProps {
    value: Settings['provider'];
    onChange: (provider: Settings['provider']) => void;
    language: string;
}

/**
 * Provider cards. Five columns from `sm` up so the row is always full; on phones the odd last card spans
 * both columns so no empty slot is left behind.
 */
export const ProviderGrid: React.FC<ProviderGridProps> = ({ value, onChange, language }) => (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {PROVIDER_BUTTONS.map(({ id, label, Icon }) => {
            const selected = value === id;
            return (
                <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange(id)}
                    className={`relative flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center text-sm font-semibold transition-colors last:col-span-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 sm:last:col-span-1 ${
                        selected
                            ? 'border-accent-400 bg-accent-50 text-accent-800'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ${selected ? 'bg-white text-slate-900 ring-accent-200' : 'bg-slate-100 text-slate-900 ring-slate-200'}`}>
                        <Icon className={`h-5 w-5 ${id === 'default' ? 'text-accent-600' : ''}`} />
                    </span>
                    <span className="min-w-0 max-w-full break-words leading-tight">{label ?? getTranslation('settings_ai_provider_default_label', language)}</span>
                    {selected && (
                        <span aria-hidden="true" className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent-600 text-white">
                            <IconCheck className="h-2.5 w-2.5" />
                        </span>
                    )}
                </button>
            );
        })}
    </div>
);
