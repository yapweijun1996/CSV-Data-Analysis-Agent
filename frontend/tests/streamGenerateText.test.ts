import { beforeEach, describe, expect, it, vi } from 'vitest';

const { streamTextMock } = vi.hoisted(() => ({
    streamTextMock: vi.fn(),
}));

vi.mock('ai', () => ({
    streamText: streamTextMock,
}));

import { streamGenerateText } from '../services/ai/streamGenerateText';

describe('streamGenerateText', () => {
    beforeEach(() => {
        streamTextMock.mockReset();
    });

    it('returns text, finish reason, and structured output', async () => {
        streamTextMock.mockReturnValue({
            fullStream: (async function* () {
                yield { type: 'text-delta' };
            })(),
            text: Promise.resolve('hello'),
            finishReason: Promise.resolve('stop'),
            output: Promise.resolve({ answer: 42 }),
        });

        await expect(streamGenerateText({ model: {} as never, messages: [] })).resolves.toEqual({
            text: 'hello',
            finishReason: 'stop',
            output: { answer: 42 },
        });
    });

    it('observes sibling output rejection when the text promise fails', async () => {
        const providerError = new Error('provider unavailable');
        streamTextMock.mockReturnValue({
            fullStream: (async function* () {})(),
            text: Promise.reject(providerError),
            finishReason: Promise.resolve('error'),
            output: Promise.reject(providerError),
        });

        await expect(streamGenerateText({ model: {} as never, messages: [] })).rejects.toBe(providerError);
    });

});
