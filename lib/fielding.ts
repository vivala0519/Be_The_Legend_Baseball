import type { FieldingStats, GameSummary, PostseasonPlayerGame } from './game-types';
import type { PostseasonBracket } from './pro-postseason';

export const FIELDING_POSITIONS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'] as const;
type FieldingPosition = typeof FIELDING_POSITIONS[number];
const fieldingPositions = new Set<string>(FIELDING_POSITIONS);

export function isFieldingPosition(position: unknown): position is FieldingPosition {
  return typeof position === 'string' && fieldingPositions.has(position);
}

export const FIELDING_COUNT_KEYS = [
  'outs', 'chances', 'playsMade', 'errors', 'doublePlayOpportunities', 'doublePlays',
  'advanceOpportunities', 'advancesPrevented', 'stealAttempts', 'caughtStealing', 'blockingChances', 'blocks',
] as const satisfies readonly (keyof FieldingStats)[];

export function emptyFieldingStats(position: string): FieldingStats {
  return {
    position, outs: 0, chances: 0, playsMade: 0, errors: 0, doublePlayOpportunities: 0, doublePlays: 0,
    advanceOpportunities: 0, advancesPrevented: 0, stealAttempts: 0, caughtStealing: 0,
    blockingChances: 0, blocks: 0, runsSaved: 0,
  };
}

export function sumFieldingStats(games: readonly Pick<GameSummary, 'defense'>[]): FieldingStats | undefined {
  let total: FieldingStats | undefined;
  let runsSavedThousandths = 0;
  for (const { defense } of games) {
    if (!defense) continue;
    total ??= emptyFieldingStats(defense.position);
    for (const key of FIELDING_COUNT_KEYS) total[key] += defense[key];
    runsSavedThousandths += Math.round(defense.runsSaved * 1000);
  }
  if (total) total.runsSaved = runsSavedThousandths / 1000;
  return total;
}

export function postseasonFieldingStats(games: readonly PostseasonPlayerGame[], bracket: Pick<PostseasonBracket, 'series'>): FieldingStats | undefined {
  const qualificationSeries = new Set(bracket.series.filter(series => series.qualification).map(series => series.id));
  return sumFieldingStats(games.filter(game => !qualificationSeries.has(game.seriesId)));
}
