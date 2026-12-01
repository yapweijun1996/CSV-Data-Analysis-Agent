import React from 'react';

interface SectionHeaderProps {
    id: string;
    icon: React.ReactNode;
    title: React.ReactNode;
    description?: React.ReactNode;
}

/** One heading style for every settings section: title (semibold 16px) over a muted description. */
export const SectionHeader: React.FC<SectionHeaderProps> = ({ id, icon, title, description }) => (
    <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 text-accent-600" aria-hidden="true">{icon}</span>
        <div className="min-w-0">
            <h3 id={id} className="text-lg font-semibold text-slate-900">{title}</h3>
            {description && <p className="mt-0.5 text-[13px] leading-5 text-slate-500">{description}</p>}
        </div>
    </div>
);
