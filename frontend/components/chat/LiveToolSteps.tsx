import React, { useState } from 'react';
import { shallow } from 'zustand/shallow';
import { useAppStore } from '../../store/useAppStore';
import { getTranslation } from '../../utils/localization';
import type { LiveToolStep } from '../../utils/liveToolSteps';

const StatusDot: React.FC<{ status: LiveToolStep['status'] }> = ({ status }) => (
    <span
        aria-hidden="true"
        className={`mt-1 inline-block h-2 w-2 shrink-0 rounded-full ${
            status === 'running' ? 'animate-pulse bg-accent-500' : status === 'error' ? 'bg-danger-500' : 'bg-success-500'
        }`}
    />
);

/** Collapsible "tool execution" block: every tool call of the current agent run, live. */
export const LiveToolSteps: React.FC = React.memo(() => {
    const steps = useAppStore(state => state.liveToolSteps, shallow);
    const language = useAppStore(state => state.settings.language);
    const [expanded, setExpanded] = useState(false);
    if (!steps || steps.length === 0) return null;
    const running = steps.filter(step => step.status === 'running').length;
    const failed = steps.filter(step => step.status === 'error').length;
    return (
        <div className="rounded-lg border border-slate-200 bg-white text-xs text-slate-600" data-testid="live-tool-steps">
            <button
                type="button"
                onClick={() => setExpanded(value => !value)}
                aria-expanded={expanded}
                className="flex min-h-[44px] w-full items-center gap-2 px-3 py-1.5 text-left font-medium text-slate-500 md:min-h-0"
            >
                <span className={`inline-block h-2 w-2 rounded-full ${running > 0 ? 'animate-pulse bg-accent-500' : failed > 0 ? 'bg-danger-500' : 'bg-success-500'}`} aria-hidden="true" />
                <span className="flex-1">{getTranslation('chat_tool_steps', language, { count: steps.length })}</span>
                <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
            </button>
            {expanded && (
                <ol className="max-h-64 space-y-1.5 overflow-y-auto border-t border-slate-100 px-3 py-2">
                    {steps.map(step => (
                        <li key={step.id} className="flex items-start gap-2">
                            <StatusDot status={step.status} />
                            <details className="min-w-0 flex-1">
                                <summary className="cursor-pointer list-none break-words">
                                    <span className="font-medium text-slate-700">{step.name}</span>
                                    {step.argsSummary && <span className="ml-1 text-slate-400">{step.argsSummary}</span>}
                                </summary>
                                {step.resultSummary && (
                                    <p className={`mt-1 break-words rounded bg-slate-50 p-1.5 ${step.status === 'error' ? 'text-danger-700' : 'text-slate-600'}`}>
                                        {step.resultSummary}
                                    </p>
                                )}
                            </details>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
});
LiveToolSteps.displayName = 'LiveToolSteps';
