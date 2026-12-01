"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getCareerAffiliation } from "@/lib/amateur-college";
import { getCareerPeakOverall, getPositionLabel, statsRates } from "@/lib/game";
import { getTeam } from "@/lib/leagues";
import type { AmateurSeasonResult, Career, SeasonResult } from "@/lib/game-types";
import { affiliationName } from "@/lib/i18n";
import { getCabinetAwards } from "@/lib/regular-season-title";
import { AmateurMark, Avatar, decimal, Modal, TeamMark } from "@/components/game-ui";
import { SeasonDetail } from "@/components/season-results";
import { TrophyCabinet } from "@/components/trophy-cabinet";
import { useLanguage } from "@/components/language-provider";

type ArchivedSeason = AmateurSeasonResult | SeasonResult;
type Summary = {
  name: string;
  avatar: number;
  position: string;
  start: number;
  end: number;
  seasons: number;
  games: number;
  peakOverall?: number;
  hall: boolean;
};

function ArchiveSeasons({ title, seasons, onSelect }: {
  title: string;
  seasons: ArchivedSeason[];
  onSelect: (season: ArchivedSeason) => void;
}) {
  const { language, t } = useLanguage();
  if (seasons.length === 0) return null;

  return <section className="archive-detail-seasons">
    <h3>{title}</h3>
    <ul>
      {[...seasons].reverse().map(season => {
        const amateur = "affiliationId" in season;
        const affiliation = amateur ? getCareerAffiliation(season.affiliationId) : undefined;
        const team = amateur ? affiliation ? affiliationName(affiliation, language) : t("아마추어 소속") : t(getTeam(season.teamId).name);
        const { avg, ops, innings, era } = statsRates(season.stats);
        const stats = season.role === "batter"
          ? t("타율 {avg} · OPS {ops}", { avg: decimal(avg), ops: decimal(ops) })
          : t("{innings}이닝 · ERA {era}", { innings, era: era.toFixed(2) });

        return <li key={season.year}>
          <button type="button" onClick={() => onSelect(season)}>
            {amateur ? <AmateurMark id={season.affiliationId} /> : <TeamMark id={season.teamId} />}
            <span className="archive-detail-season-info">
              <strong>{t("{year}년", { year: season.year })} · {team}</strong>
              <small>{t("{count}경기", { count: season.stats.g })} · {stats}</small>
            </span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </li>;
      })}
    </ul>
  </section>;
}

export function ArchivedCareerDetails({ summary, career, loading, error, onClose }: {
  summary: Summary;
  career?: Career;
  loading: boolean;
  error?: string;
  onClose: () => void;
}) {
  const { language, t } = useLanguage();
  const [season, setSeason] = useState<ArchivedSeason>();
  const contentRef = useRef<HTMLDivElement>(null);
  const professional = career?.history ?? [];
  const amateur = career?.amateur?.history ?? [];
  const peakOverall = career ? Math.max(summary.peakOverall ?? 0, getCareerPeakOverall(career)) : summary.peakOverall;

  function selectSeason(nextSeason?: ArchivedSeason) {
    setSeason(nextSeason);
    const content = contentRef.current;
    content?.focus({ preventScroll: true });
    content?.closest("dialog")?.scrollTo({ top: 0 });
  }

  const summaryParts = [t("{count}시즌", { count: summary.seasons })];
  if (Number.isFinite(summary.games)) summaryParts.push(t("{count}경기", { count: summary.games.toLocaleString(language) }));
  if (peakOverall !== undefined) summaryParts.push(t("최고 OVR {ovr}", { ovr: peakOverall }));

  return <Modal title={t("{name} 기록", { name: summary.name })} onClose={onClose} wide>
    <div ref={contentRef} className="archive-detail" tabIndex={-1}>
      {season ? <>
        <button type="button" className="button secondary archive-detail-back" onClick={() => selectSeason()}>
          <ArrowLeft size={17} aria-hidden="true" /> {t("시즌 목록")}
        </button>
        <h3 className="archive-detail-season-title">{t("{year}년 시즌", { year: season.year })}</h3>
        <SeasonDetail key={season.year} result={season} showAllGames />
      </> : <>
        <div className="archive-detail-summary">
          <Avatar avatar={summary.avatar} small />
          <div>
            <strong>{t(getPositionLabel(summary.position))} · {t("{from}–{to}년", { from: summary.start, to: summary.end })}</strong>
            <p>{summaryParts.join(" · ")}</p>
            {summary.hall && <p>{t("명예의 전당 헌액")}</p>}
          </div>
        </div>
        {loading ? <p className="muted" role="status">{t("상세 기록을 불러오고 있어요.")}</p> : !career ? (
          <p className="muted" role={error ? "alert" : undefined}>{t(error ?? "이 커리어에는 요약만 남아 있어요.")}</p>
        ) : <>
          <TrophyCabinet awards={getCabinetAwards(career)} />
          {professional.length + amateur.length === 0 && <p className="muted">{t("기록된 시즌이 없어요.")}</p>}
          <ArchiveSeasons title={t("프로 시즌")} seasons={professional} onSelect={selectSeason} />
          <ArchiveSeasons title={t("아마추어 시즌")} seasons={amateur} onSelect={selectSeason} />
        </>}
      </>}
    </div>
  </Modal>;
}
