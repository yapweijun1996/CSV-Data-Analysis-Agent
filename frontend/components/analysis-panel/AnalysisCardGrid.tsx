/**
 * PERF-303: Isolated card grid component that only re-renders when card IDs,
 * skeleton count, or layout props change. Prevents card list from re-rendering
 * when unrelated state (aiTaskStatus, reportGenerationProgress) changes in
 * the parent AnalysisPanel.
 */
import React, { memo } from 'react';
import { ErrorBoundary } from '../ErrorBoundary';
import { AnalysisCard } from '../analysis-card/AnalysisCard';
import { SkeletonCard } from '../analysis-card/SkeletonCard';

interface AnalysisCardGridProps {
    cardIds: string[];
    skeletonCount: number;
    columnCount: number;
    spotlightCardId: string | null;
    expandOverrideKey: number;
    expandOverrideValue: boolean;
    showExplorationControls: boolean;
}

export const AnalysisCardGrid: React.FC<AnalysisCardGridProps> = memo(({
    cardIds,
    skeletonCount,
    columnCount,
    spotlightCardId,
    expandOverrideKey,
    expandOverrideValue,
    showExplorationControls,
}) => {
    // A short list reads as a balanced 2-column block instead of leaving a third column empty.
    const total = cardIds.length + skeletonCount;
    const columns = Math.max(1, total <= 4 ? Math.min(columnCount, 2) : columnCount);
    return (
    // A real grid keeps rows aligned and never leaves a tall empty column beside a short chart.
    <div
        className="grid items-start gap-6"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
        {cardIds.map((cardId, index) => (
            <div
                key={cardId}
                data-card-id={cardId}
                className="animate-fade-in"
                style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}
            >
                <ErrorBoundary>
                    <AnalysisCard
                        cardId={cardId}
                        isSpotlighted={cardId === spotlightCardId}
                        expandOverrideKey={expandOverrideKey}
                        expandOverrideValue={expandOverrideValue}
                        showExplorationControls={showExplorationControls}
                    />
                </ErrorBoundary>
            </div>
        ))}
        {Array.from({ length: skeletonCount }).map((_, index) => (
            <div key={`skeleton-${index}`}>
                <SkeletonCard />
            </div>
        ))}
    </div>
    );
});

AnalysisCardGrid.displayName = 'AnalysisCardGrid';
