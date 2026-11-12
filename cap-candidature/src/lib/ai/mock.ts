import { normalize } from "../scoring";
import type {
  AnalysisResult,
  CoverLetter,
  GenerationContent,
  GenerationKind,
  InterviewPrep,
  Lang,
  OptimizedCv,
} from "./schemas";

// Moteur de DÉMONSTRATION, sans IA : comparaison de mots-clés. Il sert à faire
// tourner l'application de bout en bout sans clé d'API (développement, tests).
// Ses résultats sont signalés comme tels dans l'interface et les exports ; ils
// n'ont pas la valeur d'une analyse réelle.

const STOP = new Set(
  "avec pour dans des les une que qui sur aux par est sont vous nous votre notre and the for with you your our are will have has this that from etre avoir plus tout tous cette ces leur leurs ainsi afin ainsi poste role within into ability strong".split(
    " ",
  ),
);

const L = (lang: Lang, fr: string, en: string) => (lang === "fr" ? fr : en);

export function mockAnalysis(cv: string, job: string, lang: Lang): AnalysisResult {
  const cvLines = cv.split("\n").map((l) => l.trim()).filter(Boolean);
  const cvNorm = normalize(cv);
  const jobLines = job.split("\n").map((l) => l.trim()).filter(Boolean);
  const bullets = jobLines.filter((l) => /^([-•*·▪–]|\d+[.)])\s+/.test(l));
  const source = (bullets.length >= 4 ? bullets : jobLines.slice(1).filter((l) => l.length > 25)).slice(0, 14);

  const requirements: AnalysisResult["requirements"] = source.map((line) => {
    const label = line.replace(/^([-•*·▪–]|\d+[.)])\s+/, "");
    const words = [...new Set(normalize(label).split(" ").filter((w) => w.length >= 4 && !STOP.has(w)))];
    const hits = words.filter((w) => cvNorm.includes(w));
    const ratio = words.length ? hits.length / words.length : 0;
    const status = ratio >= 0.6 ? "demonstrated" : ratio >= 0.3 ? "partial" : "absent";
    let best = "";
    let bestN = 0;
    for (const l of cvLines) {
      const n = hits.filter((w) => normalize(l).includes(w)).length;
      if (n > bestN) [best, bestN] = [l, n];
    }
    const low = label.toLowerCase();
    const importance = /requis|required|must|essentiel|obligatoire|minimum|exig/.test(low)
      ? "essential"
      : /atout|asset|nice|souhait|preferred|bonus|idéalement/.test(low)
        ? "nice_to_have"
        : "important";
    return {
      label: label.slice(0, 160),
      category: "other" as const,
      importance,
      status,
      job_evidence: label,
      cv_evidence: status === "absent" ? "" : best.slice(0, 200),
      comment: L(
        lang,
        `Mode démonstration : ${hits.length} mot(s)-clé(s) sur ${words.length} retrouvé(s) dans le CV.`,
        `Demo mode: ${hits.length} of ${words.length} keyword(s) found in the résumé.`,
      ),
    };
  });

  const gaps = requirements.filter((r) => r.status !== "demonstrated");
  return {
    job: { title: (jobLines[0] ?? "Poste").slice(0, 90), company: "", summary: jobLines.slice(1, 3).join(" ").slice(0, 300) },
    requirements,
    strengths: requirements.filter((r) => r.status === "demonstrated").slice(0, 4).map((r) => r.label),
    recommendations: gaps.slice(0, 6).map((r, i) => ({
      priority: (r.importance === "essential" ? "high" : i < 3 ? "medium" : "low") as "high" | "medium" | "low",
      section: L(lang, "Expérience", "Experience"),
      action: L(
        lang,
        `Si vous possédez réellement cette compétence, illustrez-la par une réalisation concrète : « ${r.label} ».`,
        `If you genuinely have this skill, illustrate it with a concrete achievement: "${r.label}".`,
      ),
      rationale: L(
        lang,
        "L'offre formule cette exigence et le CV ne la démontre pas clairement.",
        "The posting states this requirement and the résumé does not clearly demonstrate it.",
      ),
      example: L(lang, "[À compléter : contexte, action menée, résultat obtenu]", "[To complete: context, action taken, result achieved]"),
      requires_candidate_input: true,
    })),
    missing_keywords: [],
    format_observations: [],
    cautions: [
      L(
        lang,
        "MODE DÉMONSTRATION : cette analyse repose sur une simple comparaison de mots-clés, sans IA. Configurez ANTHROPIC_API_KEY pour une analyse réelle.",
        "DEMO MODE: this analysis is a plain keyword comparison, with no AI. Set ANTHROPIC_API_KEY for a real analysis.",
      ),
    ],
  };
}

export function mockGeneration(kind: GenerationKind, cv: string, analysis: AnalysisResult, lang: Lang): GenerationContent {
  const lines = cv.split("\n").map((l) => l.trim()).filter(Boolean);
  const name = lines[0] ?? "";
  const demo = L(lang, "MODE DÉMONSTRATION — contenu factice, sans IA.", "DEMO MODE — placeholder content, no AI.");
  if (kind === "optimized_cv") {
    const out: OptimizedCv = {
      full_name: name,
      headline: analysis.job.title,
      contact_line: lines[1] ?? "",
      summary: demo,
      sections: [{ title: L(lang, "Contenu du CV d'origine", "Original résumé content"), entries: [{ heading: "", subheading: "", bullets: lines.slice(2, 40) }] }],
      changes: [{ change: demo, reason: "" }],
      to_complete: [demo],
    };
    return out;
  }
  if (kind === "cover_letter") {
    const out: CoverLetter = {
      subject: L(lang, `Candidature — ${analysis.job.title}`, `Application — ${analysis.job.title}`),
      greeting: L(lang, "Madame, Monsieur,", "Dear Hiring Manager,"),
      paragraphs: [demo, L(lang, "[À compléter : vos réalisations en lien avec le poste]", "[To complete: your achievements relevant to the role]")],
      closing: L(lang, "Je vous prie d'agréer mes salutations distinguées.", "Yours sincerely,"),
      signature: name,
      to_personalize: [demo],
    };
    return out;
  }
  const out: InterviewPrep = {
    pitch: demo,
    questions: analysis.requirements.slice(0, 8).map((r) => ({
      category: r.status === "demonstrated" ? ("technical" as const) : ("gap" as const),
      question: L(lang, `Parlez-nous de votre expérience concernant : ${r.label}`, `Tell us about your experience with: ${r.label}`),
      why_asked: L(lang, "Exigence formulée dans l'offre.", "Requirement stated in the posting."),
      answer_guidance: L(lang, "Méthode STAR : situation, tâche, action, résultat.", "STAR method: situation, task, action, result."),
      cv_anchor: r.cv_evidence,
    })),
    questions_to_ask: [],
  };
  return out;
}
