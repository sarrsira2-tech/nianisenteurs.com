import { q, q1 } from "./db";
import { decrypt, decryptJson } from "./crypto";
import type { AnalysisResult, GenerationContent, GenerationKind, Lang, Market } from "./ai/schemas";
import type { Scoring } from "./scoring";

// Toutes les lectures de contenus passent par ce module, et chaque requête est
// filtrée par user_id : c'est la frontière d'isolation entre clients.

export type ResumeRow = { id: string; filename: string; kind: string; char_count: number; created_at: Date; expires_at: Date };
export type AnalysisRow = {
  id: string;
  user_id: string;
  resume_id: string;
  job_title: string;
  company: string;
  market: Market;
  lang: Lang;
  score: number;
  provider: string;
  model: string;
  created_at: Date;
};
export type StoredAnalysis = { result: AnalysisResult; scoring: Scoring };
export type GenerationRow = { id: string; analysis_id: string; kind: GenerationKind; provider: string; created_at: Date };
export type StoredGeneration = { content: GenerationContent; numbers: string[] };
export type ApplicationRow = {
  id: string;
  analysis_id: string | null;
  company: string;
  title: string;
  location: string;
  url: string;
  status: string;
  applied_at: string | null;
  next_action: string;
  next_action_at: string | null;
  notes_enc: string | null;
  updated_at: Date;
};

const A_COLS = "id, user_id, resume_id, job_title, company, market, lang, score, provider, model, created_at";

export async function purgeExpired(userId: string) {
  await q("DELETE FROM resumes WHERE user_id = $1 AND expires_at < now()", [userId]);
}

export const listResumes = (userId: string) =>
  q<ResumeRow>(
    "SELECT id, filename, kind, char_count, created_at, expires_at FROM resumes WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );

export async function getResumeText(userId: string, resumeId: string): Promise<string | null> {
  const row = await q1<{ text_enc: string }>("SELECT text_enc FROM resumes WHERE id = $1 AND user_id = $2", [resumeId, userId]);
  return row ? decrypt(row.text_enc) : null;
}

export const listAnalyses = (userId: string) =>
  q<AnalysisRow>(`SELECT ${A_COLS} FROM analyses WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);

export async function getAnalysis(userId: string, id: string) {
  if (!isUuid(id)) return null;
  const row = await q1<AnalysisRow & { result_enc: string; job_text_enc: string }>(
    `SELECT ${A_COLS}, result_enc, job_text_enc FROM analyses WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  if (!row) return null;
  const { result_enc, job_text_enc, ...meta } = row;
  return { meta: meta as AnalysisRow, stored: decryptJson<StoredAnalysis>(result_enc), jobText: () => decrypt(job_text_enc) };
}

export const listGenerations = (userId: string, analysisId: string) =>
  q<GenerationRow>(
    "SELECT id, analysis_id, kind, provider, created_at FROM generations WHERE user_id = $1 AND analysis_id = $2 ORDER BY created_at DESC",
    [userId, analysisId],
  );

export async function getGeneration(userId: string, id: string) {
  if (!isUuid(id)) return null;
  const row = await q1<GenerationRow & { content_enc: string }>(
    "SELECT id, analysis_id, kind, provider, created_at, content_enc FROM generations WHERE id = $1 AND user_id = $2",
    [id, userId],
  );
  if (!row) return null;
  const { content_enc, ...meta } = row;
  return { meta: meta as GenerationRow, stored: decryptJson<StoredGeneration>(content_enc) };
}

export const listApplications = (userId: string) =>
  q<ApplicationRow>(
    `SELECT id, analysis_id, company, title, location, url, status,
            to_char(applied_at,'YYYY-MM-DD') AS applied_at, next_action,
            to_char(next_action_at,'YYYY-MM-DD') AS next_action_at, notes_enc, updated_at
     FROM applications WHERE user_id = $1 ORDER BY updated_at DESC`,
    [userId],
  );

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
