import type { FIELDING_POSITIONS } from "./fielding";

export const POSITION_RANKING_AWARDS = {
  batter: "행크 애런상",
  pitcher: "사이영상",
} as const;

export type RankingPosition = (typeof FIELDING_POSITIONS)[number] | "SP" | "RP" | "CP";

export interface PositionRankingEntry {
  careerId: string;
  name: string;
  avatar: number;
  position: RankingPosition;
  peakOverall: number;
  awardCount: number;
}

export type PositionRanking = Partial<Record<RankingPosition, PositionRankingEntry>>;

function winsPosition(entry: PositionRankingEntry, leader: PositionRankingEntry): boolean {
  if (entry.awardCount !== leader.awardCount) return entry.awardCount > leader.awardCount;
  if (entry.peakOverall !== leader.peakOverall) return entry.peakOverall > leader.peakOverall;
  if (entry.name !== leader.name) return entry.name < leader.name;
  return entry.careerId < leader.careerId;
}

export function buildPositionRanking(entries: Iterable<PositionRankingEntry>): PositionRanking {
  const leaders: PositionRanking = {};
  for (const entry of entries) {
    const leader = leaders[entry.position];
    if (!leader || winsPosition(entry, leader)) leaders[entry.position] = entry;
  }
  return leaders;
}

export const SAMPLE_POSITION_RANKING = buildPositionRanking([
  { careerId: "sample-c", position: "C", name: "차윤호", avatar: 40, peakOverall: 94, awardCount: 2 },
  { careerId: "sample-1b", position: "1B", name: "요나스 베가", avatar: 47, peakOverall: 98, awardCount: 5 },
  { careerId: "sample-2b", position: "2B", name: "정유겸", avatar: 23, peakOverall: 95, awardCount: 2 },
  { careerId: "sample-3b", position: "3B", name: "에릭 솔라노", avatar: 11, peakOverall: 97, awardCount: 4 },
  { careerId: "sample-ss", position: "SS", name: "오지완", avatar: 21, peakOverall: 96, awardCount: 3 },
  { careerId: "sample-lf", position: "LF", name: "루카 벨라", avatar: 13, peakOverall: 96, awardCount: 3 },
  { careerId: "sample-cf", position: "CF", name: "한태율", avatar: 14, peakOverall: 99, awardCount: 6 },
  { careerId: "sample-rf", position: "RF", name: "미나토 렌", avatar: 19, peakOverall: 98, awardCount: 5 },
  { careerId: "sample-sp", position: "SP", name: "강우재", avatar: 27, peakOverall: 99, awardCount: 7 },
  { careerId: "sample-rp", position: "RP", name: "사토 유신", avatar: 17, peakOverall: 95, awardCount: 2 },
  { careerId: "sample-cp", position: "CP", name: "마테오 크루스", avatar: 33, peakOverall: 97, awardCount: 4 },
]);
