import { AMATEUR_COUNTRY_CODES, getAmateurAffiliations } from "./amateur";
import { appMessages } from "./i18n-app";
import { coreMessages } from "./i18n-core";
import { creatorMessages } from "./i18n-creator";
import { educationMessages } from "./i18n-education";
import { gameMessages, gameNarratives } from "./i18n-game";
import { resultsMessages } from "./i18n-results";
import type { Language } from "./locale";
import { CALIFORNIA_SCHOOL_OPPONENTS, CALIFORNIA_STATE_FINAL_OPPONENTS } from "./youth-competitions-us";

const translations: Readonly<Record<string, readonly [string, string, string]>> = Object.assign(
  Object.create(null),
  appMessages, creatorMessages, resultsMessages, gameMessages, coreMessages, educationMessages,
);

const localeIndex = { en: 0, "zh-TW": 1, ja: 2 } as const;
type Values = Readonly<Record<string, string | number>>;
export type Translate = (source: string, values?: Values) => string;
export type { Language } from "./locale";

let nativeSchoolNames: Map<string, string> | undefined;

function schoolNameInNarrative(source: string): string | undefined {
  nativeSchoolNames ??= new Map([
    ...AMATEUR_COUNTRY_CODES.flatMap(getAmateurAffiliations),
    ...CALIFORNIA_SCHOOL_OPPONENTS,
    ...CALIFORNIA_STATE_FINAL_OPPONENTS,
  ].flatMap(({ name, nativeName }) => nativeName ? [[name, nativeName] as const] : []));
  return nativeSchoolNames.get(source);
}

function translateGameReaction(language: Exclude<Language, "ko">, source: string): string | undefined {
  const match = /^(.+)전 (\d+)대\s*(\d+)\. (.+)$/.exec(source);
  if (!match) return undefined;
  const [, matchup, runs, opponentRuns, reaction] = match;
  let boundary = matchup.lastIndexOf(" ");
  while (boundary > 0 && !translations[matchup.slice(0, boundary)]) boundary = matchup.lastIndexOf(" ", boundary - 1);
  const note = translateSource(language, reaction);
  const title = boundary > 0
    ? [translateSource(language, matchup.slice(0, boundary)), translateSource(language, matchup.slice(boundary + 1), true)]
    : [matchup];
  switch (language) {
    case "en": return title.join(" vs. ") + ": " + runs + "–" + opponentRuns + ". " + note;
    case "zh-TW": return title.join(" 對 ") + "，" + runs + " 比 " + opponentRuns + "。" + note;
    case "ja": return title.join("・") + "戦は" + runs + "対" + opponentRuns + "。" + note;
  }
}

function translateSource(language: Exclude<Language, "ko">, source: string, useNativeSchoolName = false): string {
  const index = localeIndex[language];
  const message = translations[source];
  if (message) return message[index];
  if (!/[\uac00-\ud7a3]/.test(source)) return source;
  if (useNativeSchoolName) {
    const nativeName = schoolNameInNarrative(source);
    if (nativeName) return nativeName;
  }
  const gameReaction = translateGameReaction(language, source);
  if (gameReaction) return gameReaction;
  for (const [pattern, en, zhTW, ja, playerNameGroup] of gameNarratives) {
    const match = pattern.exec(source);
    if (match) {
      return [en, zhTW, ja][index].replace(/\$(\d+)/g, (_, number: string) => {
        const part = match[Number(number)];
        if (!part || part === source) return part ?? "";
        if (Number(number) === playerNameGroup) return part;
        return part.split("·").map(piece => translateSource(language, piece.trim(), true)).join(language === "en" ? " · " : "・");
      });
    }
  }
  return source;
}

export function translate(language: Language, source: string, values?: Values): string {
  const template = language === "ko" ? source : translateSource(language, source);
  return values ? template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder) : template;
}

export function affiliationName(affiliation: { name: string; nativeName?: string }, language: Language): string {
  if (language === "ko") return affiliation.name;
  const translated = translate(language, affiliation.name);
  return translated !== affiliation.name ? translated : affiliation.nativeName ?? translated;
}
