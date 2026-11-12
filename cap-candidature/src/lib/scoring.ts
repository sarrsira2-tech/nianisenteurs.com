import type { AnalysisResult } from "./ai/schemas";

// Indice d'adéquation Cap Candidature.
// Ce N'EST PAS un score ATS : aucun logiciel de recrutement propriétaire n'est
// simulé. C'est un indicateur transparent, entièrement recalculable à la main :
//
//   indice = 100 × Σ(poids × crédit) / Σ(poids)
//
//   poids  : exigence essentielle = 3, importante = 2, atout = 1
//   crédit : démontrée = 1, partielle = 0,5, absente = 0
//
// Garde-fou : une exigence déclarée « démontrée » dont la citation n'est pas
// retrouvée mot pour mot dans le CV est plafonnée à 0,5 et signalée.

export const WEIGHTS = { essential: 3, important: 2, nice_to_have: 1 } as const;
export const CREDITS = { demonstrated: 1, partial: 0.5, absent: 0 } as const;

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** La citation figure-t-elle réellement dans le CV ? (comparaison normalisée) */
export function evidenceFound(cvNormalized: string, quote: string): boolean {
  const parts = quote
    .split(/\.{3}|…|\[\.\.\.\]/)
    .map(normalize)
    .filter((p) => p.length > 0);
  if (parts.length === 0 || parts.join(" ").length < 6) return false;
  // Les espaces sont ignorés : l'extraction PDF coupe parfois les mots ou les lignes.
  const hay = cvNormalized.replace(/ /g, "");
  return parts.every((p) => hay.includes(p.replace(/ /g, "")));
}

export type ScoredItem = { weight: number; credit: number; verified: boolean; capped: boolean };
export type Scoring = {
  score: number;
  earned: number;
  total: number;
  items: ScoredItem[];
  byImportance: Record<keyof typeof WEIGHTS, { count: number; demonstrated: number; partial: number; absent: number }>;
  unverified: number;
};

export function computeScoring(result: AnalysisResult, cvText: string): Scoring {
  const cv = normalize(cvText);
  const byImportance: Scoring["byImportance"] = {
    essential: { count: 0, demonstrated: 0, partial: 0, absent: 0 },
    important: { count: 0, demonstrated: 0, partial: 0, absent: 0 },
    nice_to_have: { count: 0, demonstrated: 0, partial: 0, absent: 0 },
  };
  let earned = 0;
  let total = 0;
  let unverified = 0;
  const items = result.requirements.map((r) => {
    const weight = WEIGHTS[r.importance];
    const verified = r.status === "absent" ? true : evidenceFound(cv, r.cv_evidence);
    let credit: number = CREDITS[r.status];
    const capped = !verified && r.status === "demonstrated";
    if (capped) credit = CREDITS.partial;
    if (!verified) unverified++;
    earned += weight * credit;
    total += weight;
    byImportance[r.importance].count++;
    byImportance[r.importance][r.status]++;
    return { weight, credit, verified, capped };
  });
  return {
    score: total === 0 ? 0 : Math.round((100 * earned) / total),
    earned,
    total,
    items,
    byImportance,
    unverified,
  };
}

/** Nombres présents dans un texte généré mais introuvables dans le CV d'origine. */
export function unsupportedNumbers(generated: string, cvText: string): string[] {
  const digits = (s: string) => s.replace(/[\s ,.]/g, "");
  const cv = digits(cvText);
  const found = generated.match(/\d[\d\s .,]*\d|\d/g) ?? [];
  const out = new Set<string>();
  for (const n of found) {
    const d = digits(n);
    if (d.length >= 2 && !cv.includes(d)) out.add(n.trim());
  }
  return [...out];
}
