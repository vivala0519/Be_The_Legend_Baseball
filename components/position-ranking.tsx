"use client";

import Image from "next/image";
import { BATTER_POSITIONS } from "@/components/batter-position-picker";
import { Avatar } from "@/components/game-ui";
import { useLanguage } from "@/components/language-provider";
import { getAwardTrophy } from "@/lib/award-trophies";
import type { PlayerRole } from "@/lib/game-types";
import { POSITION_RANKING_AWARDS, SAMPLE_POSITION_RANKING, type PositionRanking, type PositionRankingEntry } from "@/lib/position-ranking";

const FIELDER_PLACEMENT = {
  CF: [1, 5], LF: [2, 1], RF: [2, 9], SS: [3, 3], "2B": [3, 7],
  "3B": [4, 1], "1B": [4, 9], C: [6, 5],
} as const;

const PITCHERS = [
  { position: "SP", label: "선발" }, { position: "RP", label: "중계" }, { position: "CP", label: "마무리" },
] as const;

const TROPHY_IDS = {
  batter: getAwardTrophy({ name: POSITION_RANKING_AWARDS.batter, leagueId: "MLB" }),
  pitcher: getAwardTrophy({ name: POSITION_RANKING_AWARDS.pitcher, leagueId: "MLB" }),
};

function RankingTrophy({ role }: { role: PlayerRole }) {
  return <Image className="ranking-trophy" src={`/award-trophies-3d/${TROPHY_IDS[role]}.webp`}
    width={18} height={22} alt="" unoptimized />;
}

function RankingMarker({ label, shortLabel = label, role, leader }: {
  label: string;
  shortLabel?: string;
  role: PlayerRole;
  leader?: PositionRankingEntry;
}) {
  const { t } = useLanguage();
  return <div className={`ranking-marker${leader ? " has-leader" : ""}`}>
    {leader && <div className="ranking-marker-avatar" aria-hidden="true"><Avatar avatar={leader.avatar} small /></div>}
    <div className="ranking-marker-content">
      <span className="ranking-marker-position">
        <span aria-hidden="true">{t(shortLabel)}</span><span className="sr-only">{t(label)} </span>
      </span>
      {leader ? <>
        <strong className="ranking-marker-name">{t(leader.name)}</strong>
        <div className="ranking-marker-stats">
          <span><span className="sr-only">{t("최고")} </span>OVR <b>{leader.peakOverall}</b></span>
          <span className="ranking-award-count">
            <RankingTrophy role={role} />
            <span aria-hidden="true">×{leader.awardCount}</span>
            <span className="sr-only">{t("{award} {count}회", { award: t(POSITION_RANKING_AWARDS[role]), count: leader.awardCount })}</span>
          </span>
        </div>
      </> : <span className="ranking-marker-empty">{t("빈자리")}</span>}
    </div>
  </div>;
}

function RankingField({ ranking }: { ranking: PositionRanking }) {
  const { t } = useLanguage();
  return <div className="ranking-field">
    <Image className="ranking-field-image" src="/batter-position-field.webp" alt="" fill sizes="(max-width: 640px) calc(100vw - 24px), 560px" unoptimized />
    <ul className="ranking-fielders" role="list" aria-label={t("야수 포지션별 1위")}>
      {BATTER_POSITIONS.map(({ value, label }) => {
        const [row, column] = FIELDER_PLACEMENT[value];
        return <li key={value} style={{ gridRow: row, gridColumn: `${column} / span 4` }}>
          <RankingMarker label={label} shortLabel={value} role="batter" leader={ranking[value]} />
        </li>;
      })}
    </ul>
    <ul className="ranking-mound" aria-label={t("마운드 선발·중계·마무리 1위")}>
      {PITCHERS.map(({ position, label }) => <li key={position}>
        <RankingMarker label={label} role="pitcher" leader={ranking[position]} />
      </li>)}
    </ul>
  </div>;
}

export function PositionRankingView() {
  const { t } = useLanguage();
  return <section className="position-ranking" aria-label={t("포지션별 수상 샘플 랭킹")}>
    <div className="ranking-legend">
      <p>{t("샘플 랭킹")}</p>
      <div>
        <span><RankingTrophy role="batter" />{t(POSITION_RANKING_AWARDS.batter)}</span>
        <span><RankingTrophy role="pitcher" />{t(POSITION_RANKING_AWARDS.pitcher)}</span>
      </div>
    </div>
    <RankingField ranking={SAMPLE_POSITION_RANKING} />
  </section>;
}
