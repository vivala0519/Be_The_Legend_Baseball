export const LANGUAGE_OPTIONS = [
  { value: "ko", label: "한국어" },
  { value: "en", label: "English" },
  { value: "zh-TW", label: "繁體中文（台灣）" },
  { value: "ja", label: "日本語" },
] as const;

export type Language = typeof LANGUAGE_OPTIONS[number]["value"];

export const LANGUAGE_COOKIE = "btl-language";
export const DEFAULT_LANGUAGE: Language = "en";

export function resolveLanguage(preference?: string | null, country?: string | null): Language {
  const saved = LANGUAGE_OPTIONS.find(option => option.value === preference);
  if (saved) return saved.value;
  switch (country?.trim().toUpperCase()) {
    case "KR": return "ko";
    case "TW": return "zh-TW";
    case "JP": return "ja";
    default: return DEFAULT_LANGUAGE;
  }
}
