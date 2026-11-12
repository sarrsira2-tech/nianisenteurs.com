import { z } from "zod";

export const Importance = z.enum(["essential", "important", "nice_to_have"]);
export const Status = z.enum(["demonstrated", "partial", "absent"]);
export const Category = z.enum([
  "hard_skill",
  "soft_skill",
  "experience",
  "education",
  "language",
  "certification",
  "other",
]);

export const AnalysisSchema = z.object({
  job: z.object({
    title: z.string(),
    company: z.string(),
    summary: z.string(),
  }),
  requirements: z.array(
    z.object({
      label: z.string(),
      category: Category,
      importance: Importance,
      status: Status,
      job_evidence: z.string(),
      cv_evidence: z.string(),
      comment: z.string(),
    }),
  ),
  strengths: z.array(z.string()),
  recommendations: z.array(
    z.object({
      priority: z.enum(["high", "medium", "low"]),
      section: z.string(),
      action: z.string(),
      rationale: z.string(),
      example: z.string(),
      requires_candidate_input: z.boolean(),
    }),
  ),
  missing_keywords: z.array(z.string()),
  format_observations: z.array(z.string()),
  cautions: z.array(z.string()),
});
export type AnalysisResult = z.infer<typeof AnalysisSchema>;

export const OptimizedCvSchema = z.object({
  full_name: z.string(),
  headline: z.string(),
  contact_line: z.string(),
  summary: z.string(),
  sections: z.array(
    z.object({
      title: z.string(),
      entries: z.array(
        z.object({
          heading: z.string(),
          subheading: z.string(),
          bullets: z.array(z.string()),
        }),
      ),
    }),
  ),
  changes: z.array(z.object({ change: z.string(), reason: z.string() })),
  to_complete: z.array(z.string()),
});
export type OptimizedCv = z.infer<typeof OptimizedCvSchema>;

export const CoverLetterSchema = z.object({
  subject: z.string(),
  greeting: z.string(),
  paragraphs: z.array(z.string()),
  closing: z.string(),
  signature: z.string(),
  to_personalize: z.array(z.string()),
});
export type CoverLetter = z.infer<typeof CoverLetterSchema>;

export const InterviewPrepSchema = z.object({
  pitch: z.string(),
  questions: z.array(
    z.object({
      category: z.enum(["motivation", "technical", "behavioral", "situational", "gap"]),
      question: z.string(),
      why_asked: z.string(),
      answer_guidance: z.string(),
      cv_anchor: z.string(),
    }),
  ),
  questions_to_ask: z.array(z.string()),
});
export type InterviewPrep = z.infer<typeof InterviewPrepSchema>;

export type GenerationKind = "optimized_cv" | "cover_letter" | "interview_prep";
export type GenerationContent = OptimizedCv | CoverLetter | InterviewPrep;
export type Market = "ca" | "fr" | "intl";
export type Lang = "fr" | "en";
