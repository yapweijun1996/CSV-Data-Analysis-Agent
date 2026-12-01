/** One tool call of the running agent, shown live in the assistant panel. */
export interface LiveToolStep {
    id: string;
    name: string;
    argsSummary: string;
    status: 'running' | 'done' | 'error';
    resultSummary?: string;
}

interface ToolEvent {
    type: string;
    toolCallId?: string;
    toolName?: string;
    args?: unknown;
    result?: unknown;
    isError?: boolean;
}

const MAX_STEPS = 200;

const truncate = (text: string, max: number): string => {
    const flat = text.replace(/\s+/g, ' ').trim();
    return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
};

export const summarizeToolArgs = (args: unknown): string => {
    if (args === undefined || args === null) return '';
    if (typeof args === 'string') return truncate(args, 160);
    try {
        return truncate(JSON.stringify(args), 160);
    } catch {
        return '';
    }
};

export const summarizeToolResult = (result: unknown): string => {
    if (result === undefined || result === null) return '';
    if (typeof result === 'string') return truncate(result, 240);
    const content = (result as { content?: unknown }).content;
    if (Array.isArray(content)) {
        const text = content
            .map(part => (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string' ? (part as { text: string }).text : ''))
            .filter(Boolean)
            .join(' ');
        if (text) return truncate(text, 240);
    }
    try {
        return truncate(JSON.stringify(result), 240);
    } catch {
        return '';
    }
};

/** Folds a Pi agent tool event into the step list; other events leave it unchanged. */
export const applyToolEvent = (steps: LiveToolStep[], event: ToolEvent): LiveToolStep[] => {
    if (!event.toolCallId || !event.toolName) return steps;
    if (event.type === 'tool_execution_start') {
        if (steps.some(step => step.id === event.toolCallId)) return steps;
        const next = [...steps, { id: event.toolCallId, name: event.toolName, argsSummary: summarizeToolArgs(event.args), status: 'running' as const }];
        return next.length > MAX_STEPS ? next.slice(-MAX_STEPS) : next;
    }
    if (event.type === 'tool_execution_end') {
        const status = event.isError ? 'error' as const : 'done' as const;
        const resultSummary = summarizeToolResult(event.result);
        if (!steps.some(step => step.id === event.toolCallId)) {
            return [...steps, { id: event.toolCallId, name: event.toolName, argsSummary: '', status, resultSummary }];
        }
        return steps.map(step => step.id === event.toolCallId ? { ...step, status, resultSummary } : step);
    }
    return steps;
};
