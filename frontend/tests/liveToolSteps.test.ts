import { describe, expect, it } from 'vitest';
import { applyToolEvent } from '../utils/liveToolSteps';

describe('applyToolEvent', () => {
    it('tracks a tool call from start to end with summaries', () => {
        let steps = applyToolEvent([], { type: 'tool_execution_start', toolCallId: 't1', toolName: 'data_query', args: { sql: 'select 1' } });
        expect(steps).toEqual([{ id: 't1', name: 'data_query', argsSummary: '{"sql":"select 1"}', status: 'running' }]);
        steps = applyToolEvent(steps, { type: 'tool_execution_end', toolCallId: 't1', toolName: 'data_query', result: { content: [{ type: 'text', text: '26 rows' }] }, isError: false });
        expect(steps[0]).toMatchObject({ status: 'done', resultSummary: '26 rows' });
    });

    it('marks failures and ignores unrelated events', () => {
        const steps = applyToolEvent([], { type: 'tool_execution_end', toolCallId: 't2', toolName: 'x', result: 'boom', isError: true });
        expect(steps[0].status).toBe('error');
        expect(applyToolEvent(steps, { type: 'message_update' })).toBe(steps);
    });
});
