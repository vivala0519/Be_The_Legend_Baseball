"use client";

import { useState } from "react";
import { CalendarDays, ChevronRight, Trophy } from "lucide-react";
import { AMATEUR_COUNTRIES } from "@/lib/amateur";
import { COLLEGE_COMPETITIONS, getCareerAffiliation } from "@/lib/amateur-college";
import { getAmateurCompetition } from "@/lib/amateur-competitions";
import { sumFieldingStats } from "@/lib/fielding";
import { ATTRIBUTE_LABELS, POSTSEASON_CHAMPIONSHIP_AWARD, REGULAR_SEASON_CHAMPIONSHIP_AWARD, inningsLabel, isPostseasonChampionshipAward, statsRates, summarizeGames } from "@/lib/game";
import { affiliationName, type Language, type Translate } from "@/lib/i18n";
import { getLeague, getTeam } from "@/lib/leagues";
import type { AmateurSeasonResult, FieldingStats, GameSummary, PostseasonPlayerGame, ProPostseasonResult, SeasonResult, Stats } from "@/lib/game-types";
import { getPostseasonDivision, getPostseasonGroup } from "@/lib/pro-postseason";
import { getPostseasonProgress } from "@/lib/postseason-progress";
import { wonRegularSeasonTitle } from "@/lib/regular-season-title";
import { BATTER_POSITIONS } from "@/components/batter-position-picker";
import { AmateurMark, decimal, TeamMark } from "@/components/game-ui";
import { useLanguage } from "@/components/language-provider";
import { PostseasonBracketView } from "@/components/postseason-bracket";

type PlayedSeason = SeasonResult | AmateurSeasonResult;
type CompetitionResult = NonNullable<AmateurSeasonResult["competitions"]>[number];

const ELIMINATION_LABELS = {
  roundOf64: "64강", roundOf32: "32강", roundOf16: "16강", quarterfinal: "8강", semifinal: "4강", final: "준우승",
};

function competitionFinish({ outcome }: CompetitionResult, competition: ReturnType<typeof getAmateurCompetition>, t: Translate) {
  switch (outcome.kind) {
    case "champion": return t("우승");
    case "advanced": return t("다음 라운드 진출");
    case "ranked": return t("{rank}위", { rank: outcome.rank });
    case "eliminated": return t(outcome.round === "final" && competition?.advanceOnWin ? "탈락" : ELIMINATION_LABELS[outcome.round]);
    case "notQualified": return t(competition?.notQualifiedLabel ?? "출전권 미획득");
  }
}

function competitionResultsOf(season: PlayedSeason) {
  return "affiliationId" in season ? season.competitions : undefined;
}

function recordLine({ wins, losses, draws }: PlayedSeason["teamRecord"], t: Translate) {
  return draws > 0 ? t("{wins}승 {losses}패 {draws}무", { wins, losses, draws })
    : t("{wins}승 {losses}패", { wins, losses });
}

function CompetitionResults({ results, batter }: { results: CompetitionResult[]; batter: boolean }) {
  const { t } = useLanguage();
  return <ul className="season-competition-results">
    {results.map(result => {
      const competition = getAmateurCompetition(result.id);
      const Icon = competition?.format === "league" ? CalendarDays : Trophy;
      const { stats, teamRecord, outcome } = result;
      const qualified = outcome.kind !== "notQualified";
      const personal = batter ? t("{hits}안타 · {hr}홈런", { hits: stats.h, hr: stats.hr })
        : t("{innings}이닝 · {so}탈삼진", { innings: statsRates(stats).innings, so: stats.so });
      return <li className="season-competition-result" key={result.id}>
        <span className="season-competition-icon" aria-hidden="true"><Icon size={19} /></span>
        <div className="season-competition-main">
          <strong>{competition && t(competition.name)}</strong>
          {qualified && <span>{t("{count}경기 출전", { count: stats.g })} · {personal}</span>}
        </div>
        <div className="season-competition-record">
          <b className={outcome.kind === "champion" ? "is-champion" : undefined}>{competitionFinish(result, competition, t)}</b>
          {qualified && <small>{recordLine(teamRecord, t)}</small>}
        </div>
      </li>;
    })}
  </ul>;
}

function SeasonMoments({ season, competitions }: { season: PlayedSeason; competitions: CompetitionResult[] }) {
  const { language, t } = useLanguage();
  const batter = season.role === "batter";
  const gameScore = ({ stats }: GameSummary) => batter ? stats.hr * 5 + stats.h + stats.rbi
    : stats.so + (stats.w + stats.sv) * 3 + stats.outs / 3 - stats.er * 2;
  const standout = season.games.reduce<GameSummary | undefined>((best, game) => (
    game.stats.g > 0 && (!best || gameScore(game) > gameScore(best)) ? game : best
  ), undefined);
  const featured = standout ?? season.games.at(-1);
  const championships = competitions.filter(({ outcome }) => outcome.kind === "champion")
    .flatMap(({ id }) => {
      const competition = getAmateurCompetition(id);
      return competition ? [t(competition.name)] : [];
    });
  const featuredCompetition = featured?.competitionId && getAmateurCompetition(featured.competitionId);
  const opponent = featured && getCareerAffiliation(featured.opponentId);

  return <section className="t-flow-section" aria-label={t("시즌의 순간")}>
    <h3>{t("시즌의 순간")}</h3>
    <div className="season-moments">
      {championships.length > 0 && <article>
        <strong>{t("팀과 함께한 우승")}</strong>
        <p>{t("{competitions}에서 팀과 함께 우승했어요.", { competitions: championships.join(" · ") })}</p>
      </article>}
      {featured && <article>
        <strong>{t(standout ? featured.headline : "시즌 마지막 경기")}</strong>
        <p>{featuredCompetition && `${t(featuredCompetition.name)} · `}{t("{opponent}전", { opponent: opponent ? affiliationName(opponent, language) : t("상대 팀") })}</p>
        <small>{t("팀 스코어")} {featured.scoreFor} : {featured.scoreAgainst}</small>
      </article>}
      {season.injuredGames > 0 && <article>
        <strong>{t("그라운드로 돌아오기까지")}</strong>
        <p>{t("부상으로 {count}경기를 쉬며 몸을 회복했어요.", { count: season.injuredGames })}</p>
      </article>}
    </div>
  </section>;
}

function seasonTeam(season: PlayedSeason, language: Language, t: Translate) {
  if ("affiliationId" in season) {
    const affiliation = getCareerAffiliation(season.affiliationId);
    return {
      name: affiliation ? affiliationName(affiliation, language) : t("아마추어 소속"),
      competition: affiliation
        ? t((affiliation.kind === "college" ? COLLEGE_COMPETITIONS[affiliation.country] : AMATEUR_COUNTRIES[affiliation.country]).leagueName)
        : t("아마추어"),
    };
  }
  return { name: t(getTeam(season.teamId).name), competition: t(getLeague(season.leagueId).name) };
}

function SeasonTeamMark({ season, large }: { season: PlayedSeason; large?: boolean }) {
  return "affiliationId" in season
    ? <AmateurMark id={season.affiliationId} large={large} />
    : <TeamMark id={season.teamId} large={large} />;
}

function postseasonFinish(postseason: ProPostseasonResult, teamId: string, t: Translate) {
  if (postseason.championId === teamId) return t("우승");
  if (!postseason.qualified) return t("미진출");
  const lastSeries = postseason.series.findLast(series => series.teamAId === teamId || series.teamBId === teamId);
  if (!lastSeries) return t("진출");
  if (lastSeries === postseason.series.at(-1)) return t("준우승");
  return t("{name} 탈락", { name: t(lastSeries.name) });
}

export function SeasonResultView({ result: s, onDetail, onPostseasonDetail, onAdvancePostseason }: {
  result: PlayedSeason;
  onDetail: () => void;
  onPostseasonDetail: () => void;
  onAdvancePostseason?: () => void;
}) {
  const { language, t } = useLanguage();
  const rates = statsRates(s.stats);
  const batter = s.role === "batter";
  const growth = s.overallAfter - s.overallBefore;
  const changes = Object.entries(s.attributeGains)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, batter ? 2 : 1);
  const team = seasonTeam(s, language, t);
  const amateur = "affiliationId" in s;
  const postseason = amateur ? undefined : s.postseason;
  const revealedSeriesCount = postseason?.revealedSeriesCount;
  const stagedPostseason = !amateur && postseason && revealedSeriesCount !== undefined;
  const regularGroup = !amateur && postseason ? getPostseasonGroup(s.leagueId, s.teamId) : undefined;
  const awardNames = postseason ? s.awards.filter(award => !isPostseasonChampionshipAward(award))
    : amateur ? s.awards.slice() : s.awards.map(award => isPostseasonChampionshipAward(award) ? POSTSEASON_CHAMPIONSHIP_AWARD : award);
  const displayedAwards = awardNames.map(award => {
    if (amateur && award.endsWith(" 우승")) return t("{name} 우승", { name: t(award.slice(0, -3)) });
    return t(award);
  });
  if (!amateur && wonRegularSeasonTitle(s) && !awardNames.includes(REGULAR_SEASON_CHAMPIONSHIP_AWARD)) {
    const division = getPostseasonDivision(s.leagueId, s.teamId);
    displayedAwards.unshift(division ? t("{name} 우승", { name: t(division) }) : t(REGULAR_SEASON_CHAMPIONSHIP_AWARD));
  }
  const competitions = competitionResultsOf(s);
  const firstNews = s.news[0];
  const fanNews = s.news.slice(1);
  const toneLabel = { positive: "기대", neutral: "이야기", negative: "아쉬움" };

  return <section className={`season-result-root t-result${competitions ? " t-amateur-competition-result" : ""}`} aria-live="polite">
    <div className="t-flow-scroll">
      <p className="t-label">{competitions ? t("{year} · {team} 시즌 결산", { year: s.year, team: team.name })
        : t(postseason ? "{year} 정규시즌이 끝났어요" : amateur ? "{year} 아마추어 시즌이 끝났어요" : "{year} 시즌이 끝났어요", { year: s.year })}</p>
      {stagedPostseason && <section className="t-flow-section">
        <h3>{t("포스트시즌 진출")}</h3>
        <PostseasonBracketView bracket={postseason} playerTeamId={s.teamId} progress={{ revealedSeriesCount, onAdvance: onAdvancePostseason }} />
        <div className="t-flow-details"><button type="button" className="t-result-detail-button" onClick={onPostseasonDetail}>
          <span>{t("포스트시즌 기록")}</span><ChevronRight size={18} />
        </button></div>
      </section>}
      <h2>{language === "ko" ? "종합 능력치가" : t("종합 능력치")}<br /><span className="t-blue">{s.overallAfter}</span>{language === "ko" && "이 됐어요"}</h2>

      <div className="t-kv t-kv-flow">
        <div><span>{t("출전")}</span><b>{t("{count}경기", { count: s.stats.g })} · {batter ? t("{count}타석", { count: s.stats.pa }) : t("{innings}이닝", { innings: rates.innings })}</b></div>
        {batter ? <>
          <div><span>{t("안타 · 홈런")}</span><b>{t("{hits}안타 {hr}홈런", { hits: s.stats.h, hr: s.stats.hr })}</b></div>
          <div><span>{t("타율 · OPS")}</span><b>{decimal(rates.avg)} · {decimal(rates.ops)}</b></div>
        </> : <>
          <div><span>{t("승 · 패")}</span><b>{t("{wins}승 {losses}패", { wins: s.stats.w, losses: s.stats.l })}</b></div>
          <div><span>{t("세이브 · 홀드")}</span><b>{t("{sv}세이브 {hld}홀드", { sv: s.stats.sv, hld: s.stats.hld ?? 0 })}</b></div>
          <div><span>{t("평균자책점 · WHIP")}</span><b>{rates.era.toFixed(2)} · {rates.whip.toFixed(2)}</b></div>
          <div><span>{t("탈삼진")}</span><b>{s.stats.so}</b></div>
        </>}
        <div><span>{t("종합 능력치")}</span><b>{s.overallBefore} → {s.overallAfter} <span className={growth >= 0 ? "t-up" : "t-down"}>{growth >= 0 ? "+" : ""}{growth}</span></b></div>
        {changes.map(([attribute, change]) => <div key={attribute}>
          <span>{t("{attribute} 변화", { attribute: t(ATTRIBUTE_LABELS[attribute] || attribute) })}</span>
          <b><span className={change >= 0 ? "t-up" : "t-down"}>{change >= 0 ? "+" : ""}{change}</span></b>
        </div>)}
      </div>

      <section className="t-flow-section">
        <h3>{t(postseason ? "정규시즌" : "대회 결과")}</h3>
        {competitions ? <CompetitionResults results={competitions} batter={batter} /> : <div className="t-li t-li-flat">
          <span className="t-av t-av-logo"><SeasonTeamMark season={s} /></span>
          <span className="t-li-main"><b>{team.competition}</b><span>{team.name} · {recordLine(s.teamRecord, t)}</span></span>
          <span className="t-li-end"><b>{s.championship && !postseason ? t("우승") : `${regularGroup ? `${t(regularGroup)} ` : ""}${t("{rank}위", { rank: s.teamRecord.rank })}`}</b></span>
        </div>}
        {displayedAwards.length > 0 && <div className="t-result-awards" aria-label={t("시즌 수상")}>{displayedAwards.map((award, index) => <span key={`${award}-${index}`}>{award}</span>)}</div>}
      </section>

      {!amateur && postseason && !stagedPostseason && <section className="t-flow-section">
        <h3>{t("포스트시즌")}</h3>
        <div className="t-li t-li-flat postseason-result-summary">
            <span className="t-av t-av-logo"><TeamMark id={postseason.qualified ? postseason.championId : s.teamId} /></span>
            <span className="t-li-main">{postseason.qualified
              ? <><b>{t("우승팀 {team}", { team: t(getTeam(postseason.championId).name) })}</b><span>{t("개인 출전 {count}경기", { count: postseason.stats.g })}</span></>
              : <b>{team.name}</b>}
            </span>
            <span className="t-li-end"><b>{postseasonFinish(postseason, s.teamId, t)}</b></span>
        </div>
        <div className="t-flow-details"><button type="button" className="t-result-detail-button" onClick={onPostseasonDetail}>
          <span>{t("포스트시즌 기록")}</span><ChevronRight size={18} />
        </button></div>
      </section>}

      {competitions && <SeasonMoments season={s} competitions={competitions} />}

      {s.news.length > 0 && <section className="t-flow-section" aria-label={t("언론·팬 반응")}>
        <h3>{t("언론·팬 반응")}</h3>
        <div className="rx-flat"><div className="rx-feed">
          {firstNews && <article className={`rx-press rx-${firstNews.tone}`}>
            <div className="rx-press-source"><span className="rx-press-logo" aria-hidden="true"><span>{t(firstNews.source).slice(0, 1)}</span></span><b>{t(firstNews.source)}</b><span>· {t("기사")}</span></div>
            <p className="rx-press-headline">{t(firstNews.title)}</p>
          </article>}
          <div className="rx-fans">{fanNews.map((news, index) => <article className={`rx-fan rx-${news.tone}`} key={index}>
            <span className={`rx-avatar ${news.tone === "positive" ? "is-gold" : news.tone === "negative" ? "is-red" : "is-blue"}`} aria-hidden="true">{t(news.source).slice(0, 1)}</span>
            <div className="rx-body"><div className="rx-meta"><b>{t(news.source)}</b><em className="rx-tone">{t(toneLabel[news.tone])}</em></div><p className="rx-text">{t(news.title)}</p><div className="rx-foot"><span className="rx-site">{t("{year} 시즌 · 팬 반응", { year: s.year })}</span></div></div>
          </article>)}</div>
          <p className="rx-note">{t("시즌 결과를 바탕으로 만들어진 게임 속 가상 반응이에요")}</p>
        </div></div>
      </section>}

      <div className="t-flow-details"><button type="button" className="t-result-detail-button" onClick={onDetail}><span>{t(postseason ? "정규시즌 상세 기록" : "상세 기록")}</span><ChevronRight size={18} /></button></div>
    </div>
  </section>;
}

function PlayerStats({ stats, batter, injuredGames }: { stats: Stats; batter: boolean; injuredGames?: number }) {
  const { t } = useLanguage();
  const rates = statsRates(stats);
  const cells: [string, string | number][] = batter
    ? [
        ["경기", stats.g], ["타석", stats.pa], ["타수", stats.ab], ["안타", stats.h],
        ["2루타", stats.doubles], ["3루타", stats.triples], ["홈런", stats.hr], ["타점", stats.rbi],
        ["득점", stats.r], ["볼넷", stats.bb], ["삼진", stats.so], ["타율", decimal(rates.avg)],
        ["출루율", decimal(rates.obp)], ["장타율", decimal(rates.slg)], ["OPS", decimal(rates.ops)],
      ]
    : [
        ["경기", stats.g], ["이닝", rates.innings], ["승리", stats.w], ["패배", stats.l],
        ["세이브", stats.sv], ["홀드", stats.hld ?? 0], ["승률", decimal(rates.winPct)],
        ["자책점", stats.er], ["피안타", stats.ha], ["볼넷", stats.bba], ["탈삼진", stats.so],
        ["ERA", rates.era.toFixed(2)], ["WHIP", rates.whip.toFixed(2)],
      ];
  if (!batter && injuredGames !== undefined) cells.push(["부상 결장", injuredGames]);
  return <div className="detail-stats">{cells.map(([label, value]) => <div key={label}><span>{t(label)}</span><strong>{value}</strong></div>)}</div>;
}

type FieldingColumn = [label: string, value: (fielding: FieldingStats, language: Language) => string | number];
const fieldingColumns: FieldingColumn[] = [
  ["포지션", fielding => BATTER_POSITIONS.find(({ value }) => value === fielding.position)?.label ?? fielding.position],
  ["수비 이닝", fielding => inningsLabel(fielding.outs)],
  ["수비 처리 / 기회", fielding => `${fielding.playsMade} / ${fielding.chances}`],
  ["실책", fielding => fielding.errors],
  ["병살 성공 / 기회", fielding => `${fielding.doublePlays} / ${fielding.doublePlayOpportunities}`],
  ["진루 저지 / 기회", fielding => `${fielding.advancesPrevented} / ${fielding.advanceOpportunities}`],
  ["평균 대비 실점 억제", (fielding, language) => fielding.runsSaved.toLocaleString(language, { signDisplay: "exceptZero", maximumFractionDigits: 2 })],
];
const catcherFieldingColumns: FieldingColumn[] = [
  ...fieldingColumns,
  ["도루 저지 / 시도", fielding => `${fielding.caughtStealing} / ${fielding.stealAttempts}`],
  ["블로킹 성공 / 기회", fielding => `${fielding.blocks} / ${fielding.blockingChances}`],
];

function FieldingSummary({ defense, games }: { defense?: FieldingStats; games: readonly GameSummary[] }) {
  const { language, t } = useLanguage();
  if (!defense) return <p className="muted season-fielding-empty">{t("개인 수비 기록이 집계되지 않았어요.")}</p>;
  const columns = defense.position === "C" ? catcherFieldingColumns : fieldingColumns;
  return <div className="detail-stats season-fielding-stats">
    <div><span>{t("수비 경기")}</span><strong>{games.filter(game => (game.defense?.outs ?? 0) > 0).length}</strong></div>
    {columns.map(([label, value]) => <div key={label}><span>{t(label)}</span><strong>{t(String(value(defense, language)))}</strong></div>)}
  </div>;
}

function PlayerGameTable({ games, batter, amateur = false, seriesNames, fielding = false }: {
  games: (GameSummary | PostseasonPlayerGame)[];
  batter: boolean;
  amateur?: boolean;
  seriesNames?: ReadonlyMap<string, string>;
  fielding?: boolean;
}) {
  const { language, t } = useLanguage();
  const columns = games.some(game => game.defense?.position === "C") ? catcherFieldingColumns : fieldingColumns;
  return <div className={fielding ? "table-scroll season-fielding-games" : "table-scroll"} tabIndex={fielding ? 0 : undefined}>
    <table aria-label={fielding ? t("경기별 개인 수비 기록") : undefined}>
      <thead><tr><th scope="col">{t("경기")}</th><th scope="col">{t("상대")}</th>{fielding
        ? columns.map(([label]) => <th key={label} scope="col">{t(label)}</th>)
        : <><th scope="col">{t("결과")}</th><th scope="col">{t("스코어")}</th><th scope="col">{t("나의 기록")}</th></>}
      </tr></thead>
      <tbody>{games.map(game => {
        const competition = game.competitionId && getAmateurCompetition(game.competitionId);
        const opponent = amateur ? getCareerAffiliation(game.opponentId) : undefined;
        const { stats } = game;
        return <tr key={game.id}>
          <td>{"seriesId" in game ? <>{t("{number}차전", { number: game.gameNumber })} <small className="season-game-competition">{seriesNames?.get(game.seriesId)}</small></>
            : <>#{game.number}{competition && <small className="season-game-competition">{t(competition.name)}</small>}</>}</td>
          <td><span className="table-team">{amateur
            ? <><AmateurMark id={game.opponentId} />{opponent ? affiliationName(opponent, language) : t("상대 팀")}</>
            : <><TeamMark id={game.opponentId} />{t(getTeam(game.opponentId).shortName)}</>}</span></td>
          {fielding ? <FieldingGameCells game={game} columns={columns} /> : <>
            <td><span className={`game-result ${game.result}`}>{game.result}</span></td>
            <td>{game.scoreFor} : {game.scoreAgainst}</td>
            <td>{!stats.g ? t("미출전") : batter
              ? <>{t("{ab}타수 {hits}안타", { ab: stats.ab, hits: stats.h })}{stats.hr > 0 && ` ${t("{count}홈런", { count: stats.hr })}`}</>
              : <>{t("{innings}이닝 {er}자책 {so}삼진", { innings: statsRates(stats).innings, er: stats.er, so: stats.so })}
                {stats.sv > 0 && ` · ${t("세이브")}`}{(stats.hld ?? 0) > 0 && ` · ${t("홀드")}`}</>}</td>
          </>}
        </tr>;
      })}</tbody>
  </table></div>;
}

function FieldingGameCells({ game, columns }: { game: GameSummary; columns: FieldingColumn[] }) {
  const { language, t } = useLanguage();
  const { defense } = game;
  if (!defense) return <td colSpan={columns.length}>{t(game.stats.g ? "미집계" : "미출전")}</td>;
  return <>{columns.map(([label, value]) => <td key={label}>{t(String(value(defense, language)))}</td>)}</>;
}

function PostseasonDetail({ postseason, teamId, batter, fielding }: {
  postseason: ProPostseasonResult; teamId: string; batter: boolean; fielding: boolean;
}) {
  const { t } = useLanguage();
  const progress = getPostseasonProgress(postseason, postseason.revealedSeriesCount);
  const seriesNames = new Map(progress.revealedSeries.map(series => [series.id, t(series.name)]));
  const qualificationSeries = new Set(progress.revealedSeries.filter(series => series.qualification).map(series => series.id));
  const playoffGames = postseason.games.filter(game => seriesNames.has(game.seriesId) && !qualificationSeries.has(game.seriesId));
  const qualificationGames = postseason.games.filter(game => qualificationSeries.has(game.seriesId));
  const defense = fielding ? (progress.complete ? postseason.defense : sumFieldingStats(playoffGames)) : undefined;
  return <>
    <PostseasonBracketView bracket={postseason} playerTeamId={teamId} progress={postseason.revealedSeriesCount === undefined
      ? undefined : { revealedSeriesCount: postseason.revealedSeriesCount }} />
    <section className="postseason-section">
      <h3>{t(fielding ? "포스트시즌 수비 기록" : "개인 포스트시즌 기록")}</h3>
      {playoffGames.length > 0 ? <>
        {fielding ? <FieldingSummary defense={defense} games={playoffGames} />
          : <PlayerStats stats={progress.complete ? postseason.stats : summarizeGames(playoffGames).stats} batter={batter} />}
        {(!fielding || defense) && <>
          <h4>{t(fielding ? "경기별 수비 기록" : "경기별 개인 기록")}</h4>
          <PlayerGameTable games={playoffGames} batter={batter} seriesNames={seriesNames} fielding={fielding} />
        </>}
      </> : <p className="muted">{t(!progress.complete ? "공개된 소속 팀 경기가 아직 없어요." : postseason.qualified
        ? "개인 포스트시즌 경기 기록이 없어요." : "소속 팀이 포스트시즌에 진출하지 못했어요.")}</p>}
    </section>
    {qualificationGames.length > 0 && (!fielding || qualificationGames.some(game => game.defense)) && <section className="postseason-section">
      <h3>{t(fielding ? "순위 결정전 수비 기록" : "순위 결정전 개인 기록")}</h3>
      <PlayerGameTable games={qualificationGames} batter={batter} seriesNames={seriesNames} fielding={fielding} />
    </section>}
  </>;
}

export function SeasonDetail({ result: s, showDraft = true, initialView = "regular", showAllGames = false }: {
  result: PlayedSeason;
  showDraft?: boolean;
  initialView?: "regular" | "postseason";
  showAllGames?: boolean;
}) {
  const { language, t } = useLanguage();
  const batter = s.role === "batter";
  const team = seasonTeam(s, language, t);
  const amateur = "affiliationId" in s;
  const draft = amateur && showDraft ? s.draft : undefined;
  const internationalSigning = amateur && showDraft ? s.internationalSigning?.decision : undefined;
  const postseason = amateur ? undefined : s.postseason;
  const regularDefense = amateur ? undefined : s.defense;
  const competitions = competitionResultsOf(s);
  const [view, setView] = useState(initialView);
  const [recordType, setRecordType] = useState<"batting" | "fielding">("batting");
  const [selectedCompetition, setSelectedCompetition] = useState("");
  const fielding = !amateur && batter && recordType === "fielding";
  const games = selectedCompetition
    ? s.games.filter(game => game.competitionId === selectedCompetition)
    : fielding || showAllGames ? s.games.slice() : s.games.filter(game => game.stats.g > 0).slice(-15);
  games.reverse();

  return <div className="season-detail">
    <div className="detail-player">
      <SeasonTeamMark season={s} large />
      <div>
        <h3>{team.name}</h3>
        <p>{amateur ? team.competition : s.leagueId} · {t("{age}세", { age: s.age })} · OVR {s.overallBefore} → {s.overallAfter}</p>
        {draft && <p>{t("{league} 드래프트", { league: draft.leagueId })} · {draft.status === "drafted"
          ? `${t(getTeam(draft.teamId).name)} ${t("{round}라운드 {pick}순위", { round: draft.round, pick: draft.pick })} (${t("전체 {pick}순위", { pick: draft.overallPick })})`
          : t("미지명")}</p>}
        {internationalSigning?.status === "accepted" && <p>{t("MLB 국제 아마추어 계약 · {team} 입단", { team: t(getTeam(internationalSigning.teamId).name) })}</p>}
        {internationalSigning?.status === "declined" && <p>{t("MLB 제안 거절 후 국내 드래프트 참가")}</p>}
      </div>
    </div>
    {postseason && <div className="season-detail-switch" role="group" aria-label={t("시즌 기록 구분")}>
      <button type="button" aria-pressed={view === "regular"} onClick={() => setView("regular")}>{t("정규시즌")}</button>
      <button type="button" aria-pressed={view === "postseason"} onClick={() => setView("postseason")}>{t("포스트시즌")}</button>
    </div>}
    {!amateur && batter && <div className="season-detail-switch" role="group" aria-label={t("개인 기록 유형")}>
      <button type="button" aria-pressed={recordType === "batting"} onClick={() => setRecordType("batting")}>{t("타격")}</button>
      <button type="button" aria-pressed={recordType === "fielding"} onClick={() => setRecordType("fielding")}>{t("수비")}</button>
    </div>}
    {!amateur && postseason && view === "postseason" ? <PostseasonDetail postseason={postseason} teamId={s.teamId} batter={batter} fielding={fielding} /> : <>
      {fielding ? <FieldingSummary defense={regularDefense} games={s.games} /> : <PlayerStats stats={s.stats} batter={batter} injuredGames={s.injuredGames} />}
      {(!fielding || regularDefense) && <>
        <h3>{t(fielding ? "경기별 수비 기록" : "경기별 기록")}{!fielding && !showAllGames && !selectedCompetition && <small>{t("최근 출전 15경기")}</small>}</h3>
        {competitions && <label className="season-game-filter">
          {t("대회")}
          <select value={selectedCompetition} onChange={event => setSelectedCompetition(event.target.value)}>
            <option value="">{t("전체 대회")}</option>
            {competitions.map(({ id }) => {
              const competition = getAmateurCompetition(id);
              return <option key={id} value={id}>{competition && t(competition.name)}</option>;
            })}
          </select>
        </label>}
        {games.length > 0 ? <PlayerGameTable games={games} batter={batter} amateur={amateur} fielding={fielding} />
          : <p className="muted">{t(selectedCompetition ? "이번 시즌에 치른 대회 경기가 없어요." : "이번 시즌에는 출전한 경기 기록이 없어요.")}</p>}
      </>}
    </>}
    {(!batter || fielding) && <p className="muted small">{t("이닝의 소수점 뒤 숫자는 아웃 수예요. 5.2이닝은 5와 2/3이닝을 뜻합니다.")}</p>}
  </div>;
}
