import { describe, expect, it } from 'vitest';
import { getComposerBusyState } from '../components/chat/ChatComposer';

const base = {
    currentView: 'analysis_dashboard',
    isBusy: true,
    isGeneratingReport: false,
    goalState: 'ready',
    isTaskStatusActive: true,
    latestProgressText: null,
    language: 'English',
} as unknown as Parameters<typeof getComposerBusyState>[0];

describe('getComposerBusyState cleaning stage', () => {
    it('shows cleaning while no card exists yet', () => {
        const state = getComposerBusyState({ ...base, cleaningRunStatus: 'running', analysisCardCount: 0 });
        expect(state?.title).toBe('Cleaning dataset');
    });

    it('follows the analysis once charts are on the dashboard, even if the cleaning record still says running', () => {
        const state = getComposerBusyState({ ...base, cleaningRunStatus: 'running', analysisCardCount: 3 });
        expect(state?.title).not.toBe('Cleaning dataset');
    });
});
