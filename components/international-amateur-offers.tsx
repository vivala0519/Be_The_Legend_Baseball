"use client";

import { useEffect, useId, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { money, TeamMark } from "@/components/game-ui";
import { useLanguage } from "@/components/language-provider";
import type { LeagueId, Offer } from "@/lib/game-types";
import { getTeam } from "@/lib/leagues";

export function InternationalAmateurOffers({
  offers, domesticLeague, selectedId, onSelect, onAccept, onDecline,
}: {
  offers: readonly Offer[];
  domesticLeague: LeagueId;
  selectedId?: string;
  onSelect: (id: string) => void;
  onAccept: (id: string) => void;
  onDecline: () => void;
}) {
  const { language, t } = useLanguage();
  const group = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const selected = offers.find(offer => offer.id === selectedId);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  return <section className="panel offer-section" aria-labelledby={`${group}-heading`}>
    <div className="section-heading">
      <div>
        <span className="eyebrow">{t("고교 졸업 · 국제 아마추어 계약")}</span>
        <h2 ref={heading} id={`${group}-heading`} tabIndex={-1}>{t("MLB {count}개 구단의 입단 제안", { count: offers.length })}</h2>
      </div>
    </div>
    <fieldset className="international-amateur-options">
      <legend>{t("입단할 구단")}</legend>
      {offers.map(offer => <label key={offer.id} className="international-amateur-offer">
        <TeamMark id={offer.teamId} />
        <span>
          <strong>{t(getTeam(offer.teamId).name)}</strong>
          <small>{t("연봉 {salary}", { salary: money(offer.salary, language) })} · {t("{years}년 계약", { years: offer.years })} · {t(offer.role)}</small>
        </span>
        <input type="radio" name={group} value={offer.id} checked={selectedId === offer.id} onChange={() => onSelect(offer.id)} />
      </label>)}
    </fieldset>
    <div className="offer-actions international-amateur-actions">
      <button type="button" className="button primary" disabled={!selected} onClick={() => selected && onAccept(selected.id)}>
        {t("계약하고 MLB 입단하기")} <ArrowRight size={18} aria-hidden="true" />
      </button>
      <button type="button" className="button secondary" onClick={onDecline}>{t("모두 거절하고 {league} 드래프트 참가", { league: domesticLeague })}</button>
    </div>
  </section>;
}
