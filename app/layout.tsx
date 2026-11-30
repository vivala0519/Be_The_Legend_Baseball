import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { LanguageProvider } from "@/components/language-provider";
import { translate } from "@/lib/i18n";
import { LANGUAGE_COOKIE, resolveLanguage } from "@/lib/locale";
import "./globals.css";

const getRequestLanguage = cache(async () => {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  const country = requestHeaders.get("cf-ipcountry") ?? requestHeaders.get("x-vercel-ip-country");
  return resolveLanguage(requestCookies.get(LANGUAGE_COOKIE)?.value, country);
});

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();
  return {
    title: translate(language, "비 더 레전드"),
    description: translate(language, "KBO, NPB, MLB, CPBL. 첫 타석부터 마지막 인사까지, 선택으로 완성하는 나만의 야구 커리어."),
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = await getRequestLanguage();
  return (
    <html lang={language}>
      <body className="antialiased"><LanguageProvider initialLanguage={language}>{children}</LanguageProvider></body>
    </html>
  );
}
