import { cookies, headers } from "next/headers";
import { fr, type Dict } from "./fr";
import { en } from "./en";

export type Locale = "fr" | "en";
export const LOCALE_COOKIE = "cc_locale";
export const dicts: Record<Locale, Dict> = { fr, en };
export type { Dict };

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (c === "fr" || c === "en") return c;
  const accept = (await headers()).get("accept-language") ?? "";
  return /^\s*en\b/i.test(accept) ? "en" : "fr";
}

export async function getT(): Promise<{ t: Dict; locale: Locale }> {
  const locale = await getLocale();
  return { t: dicts[locale], locale };
}

export function fmtDate(d: Date | string | null, locale: Locale): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", { dateStyle: "medium" }).format(new Date(d));
}
