"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Shield, Trophy } from "lucide-react";
import { BATTER_POSITIONS } from "@/components/batter-position-picker";
import { PITCHER_POSITIONS } from "@/components/creator";
import { BrandBall, Modal } from "@/components/game-ui";
import { useLanguage } from "@/components/language-provider";
import { AwardTrophyIcon } from "@/components/trophy-cabinet";
import { getPositionCode } from "@/lib/game";
import type { Player } from "@/lib/game-types";
import { LEAGUES, type LeagueId } from "@/lib/leagues";
import { getAvailableTrophies } from "@/lib/trophy-catalog";

const GUIDE_STEPS = [
  { n: "01", title: "나의 유니폼을 고르세요", text: "타자·투수를 고르고, 국적에 맞는 고교 야구부나 아카데미에서 시작해요." },
  { n: "02", title: "한 시즌을 살아보세요", text: "훈련과 운영 방식을 선택하고 시즌을 보내면 출전과 경기 기록, 성장과 이야기가 펼쳐집니다." },
  { n: "03", title: "프로에 도전하세요", text: "고교 졸업 때 MLB 입단 제안을 받으면 국내 드래프트 전에 계약할 수 있어요. 드래프트에서 지명되면 해당 구단에 입단해요. 미지명되면 합격한 대학을 골라 진학하고, 4학년까지 매 시즌 드래프트에 도전해요." },
  { n: "04", title: "당신만의 전설을 남기세요", text: "기록과 수상으로 명예의 전당에 도전하세요. 은퇴 후에는 커리어의 최고 OVR과 수상 내역을 확인할 수 있어요." },
];

export function HelpDialog({ onClose, initialLeague, player }: {
  onClose: () => void;
  initialLeague?: LeagueId | null;
  player?: Pick<Player, "role" | "position">;
}) {
  const { t } = useLanguage();
  const [catalog, setCatalog] = useState(false);
  const [leagueId, setLeagueId] = useState<LeagueId>(initialLeague ?? "KBO");
  const [position, setPosition] = useState<string>(() => {
    const options = player?.role === "pitcher" ? PITCHER_POSITIONS : BATTER_POSITIONS;
    const code = player && getPositionCode(player.position);
    return options.find(option => option.value === code)?.value ?? options[0].value;
  });
  const catalogButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const viewChanged = useRef(false);

  function showCatalog(show: boolean) {
    viewChanged.current = true;
    setCatalog(show);
  }

  useEffect(() => {
    if (!viewChanged.current) return;
    const button = catalog ? backButton.current : catalogButton.current;
    button?.closest("dialog")?.scrollTo({ top: 0 });
    button?.focus({ preventScroll: true });
    viewChanged.current = false;
  }, [catalog]);

  return <Modal title={t(catalog ? "트로피 리스트" : "도움말")} onClose={onClose} wide={catalog}>
    {catalog ? <>
      <button type="button" ref={backButton} className="text-button trophy-catalog-back" onClick={() => showCatalog(false)}>
        <ArrowLeft size={17} aria-hidden="true" /> {t("도움말로 돌아가기")}
      </button>
      <div className="trophy-catalog-filters">
        <div className="trophy-catalog-leagues" role="group" aria-label={t("리그")}>
          {LEAGUES.map(({ id }) => <button key={id} type="button" aria-pressed={leagueId === id} onClick={() => setLeagueId(id)}>{id}</button>)}
        </div>
        <label className="trophy-catalog-position">
          <span>{t("포지션")}</span>
          <select value={position} onChange={event => setPosition(event.target.value)}>
            <optgroup label={t("타자")}>
              {BATTER_POSITIONS.map(({ value, label }) => <option key={value} value={value}>{t(label)}</option>)}
            </optgroup>
            <optgroup label={t("투수")}>
              {PITCHER_POSITIONS.map(({ value, label }) => <option key={value} value={value}>{t(label)}</option>)}
            </optgroup>
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </label>
      </div>
      <ul className="trophy-catalog-grid" aria-label={t("받을 수 있는 트로피")}>
        {getAvailableTrophies(leagueId, position).map(award => <li key={award.name}>
          <AwardTrophyIcon award={award} />
          <strong>{t(award.name)}</strong>
        </li>)}
      </ul>
    </> : <>
      <button type="button" ref={catalogButton} className="button secondary trophy-catalog-open" onClick={() => showCatalog(true)}>
        <Trophy size={19} aria-hidden="true" /> {t("트로피 리스트")} <ChevronRight size={18} aria-hidden="true" />
      </button>
      <div className="guide-steps">{GUIDE_STEPS.map(({ n, title, text }) => <div key={n}>
        <span>{n}</span><div><h3>{t(title)}</h3><p>{t(text)}</p></div>
      </div>)}</div>
      <div className="guide-note"><Shield size={19} aria-hidden="true" /><p>{t("실제 학교·아카데미와 구단을 무대로 가상 선수가 활약합니다. 일정·드래프트·계약·등록·시상은 게임용으로 간소화했으며 실제 경기 결과와 무관합니다. 진행은 이 브라우저에 저장되고 설정에서 파일로 옮길 수 있어요.")}</p></div>
      <button type="button" className="button primary wide-button" onClick={onClose}>{t("알겠어요, 플레이볼")} <BrandBall size={19} /></button>
    </>}
  </Modal>;
}
