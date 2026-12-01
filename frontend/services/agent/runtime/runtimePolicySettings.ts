import {
    AGENT_DEFAULT_MAX_TURNS,
    AGENT_DEFAULT_TOOL_OUTPUT_CUTOFF,
    CONTEXT_MAX_SQL_PREVIEW_CHARS,
    CONTEXT_MAX_WORKSPACE_ACTION_CHARS,
    CONTEXT_MAX_OBSERVATION_CHARS,
} from '../../../config/agentDefaults';

export interface LongSessionContextPolicy {
    toolOutputCutoff: number;
    vectorHits: number;
    recentChatWindow: number;
    relatedCards: number;
    memoryHits: number;
    cardContextCards: number;
    cardContextRows: number;
    rawSampleRows: number;
    activeTurnStepWindow: number;
    maxSqlPreviewChars: number;
    maxWorkspaceActionChars: number;
    maxObservationChars: number;
}

export const DEFAULT_MAX_AGENT_TURNS = AGENT_DEFAULT_MAX_TURNS;

/** Fixed number of recent tool outputs kept in the legacy context summaries (not user-configurable). */
const TOOL_OUTPUT_WINDOW = AGENT_DEFAULT_TOOL_OUTPUT_CUTOFF;

export const resolveToolOutputCutoff = (): number => TOOL_OUTPUT_WINDOW;

export const resolveLongSessionContextPolicy = (): LongSessionContextPolicy => {
    const toolOutputCutoff = resolveToolOutputCutoff();

    return {
        toolOutputCutoff,
        vectorHits: Math.min(5, Math.max(3, toolOutputCutoff)),
        recentChatWindow: Math.min(6, Math.max(4, toolOutputCutoff)),
        relatedCards: Math.min(3, Math.max(1, toolOutputCutoff)),
        memoryHits: Math.min(2, Math.max(1, toolOutputCutoff)),
        cardContextCards: Math.min(4, Math.max(1, toolOutputCutoff)),
        cardContextRows: Math.min(5, Math.max(2, toolOutputCutoff)),
        rawSampleRows: Math.min(8, Math.max(3, toolOutputCutoff)),
        activeTurnStepWindow: Math.min(4, Math.max(2, toolOutputCutoff)),
        maxSqlPreviewChars: CONTEXT_MAX_SQL_PREVIEW_CHARS,
        maxWorkspaceActionChars: CONTEXT_MAX_WORKSPACE_ACTION_CHARS,
        maxObservationChars: CONTEXT_MAX_OBSERVATION_CHARS,
    };
};
