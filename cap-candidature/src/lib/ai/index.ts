import { AiError, MODEL, callStructured } from "./anthropic";
import { mockAnalysis, mockGeneration } from "./mock";
import { analysisSystem, analysisUser, generationSystem, generationUser } from "./prompts";
import {
  AnalysisSchema,
  CoverLetterSchema,
  InterviewPrepSchema,
  OptimizedCvSchema,
  type AnalysisResult,
  type GenerationContent,
  type GenerationKind,
  type Lang,
  type Market,
} from "./schemas";

export { AiError };
export type Provider = "anthropic" | "mock";

/**
 * Le moteur réel est utilisé dès qu'une clé est configurée. Sans clé, le moteur
 * de démonstration n'est accepté qu'hors production, ou si AI_PROVIDER=mock est
 * posé explicitement : jamais de bascule silencieuse en production.
 */
export function provider(): Provider {
  const forced = process.env.AI_PROVIDER;
  if (forced === "mock") return "mock";
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || forced === "anthropic") return "anthropic";
  if (process.env.NODE_ENV !== "production") return "mock";
  throw new AiError("auth");
}

export const modelName = (p: Provider) => (p === "mock" ? "demo-keywords" : MODEL);

export async function runAnalysis(cv: string, job: string, lang: Lang, market: Market) {
  const p = provider();
  const result: AnalysisResult =
    p === "mock"
      ? mockAnalysis(cv, job, lang)
      : await callStructured(AnalysisSchema, analysisSystem(lang, market), analysisUser(cv, job));
  if (result.requirements.length === 0) throw new AiError("invalid");
  return { result, provider: p, model: modelName(p) };
}

const GEN_SCHEMAS = {
  optimized_cv: OptimizedCvSchema,
  cover_letter: CoverLetterSchema,
  interview_prep: InterviewPrepSchema,
} as const;

export async function runGeneration(
  kind: GenerationKind,
  cv: string,
  job: string,
  analysis: AnalysisResult,
  lang: Lang,
  market: Market,
) {
  const p = provider();
  const content: GenerationContent =
    p === "mock"
      ? mockGeneration(kind, cv, analysis, lang)
      : await callStructured(GEN_SCHEMAS[kind], generationSystem(kind, lang, market), generationUser(cv, job, analysis));
  return { content, provider: p };
}
