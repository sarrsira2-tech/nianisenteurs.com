"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  CONSENT_VERSION,
  createSession,
  destroySession,
  hashPassword,
  requireAdmin,
  requireUser,
  verifyPassword,
} from "@/lib/auth";
import { q, q1 } from "@/lib/db";
import { encrypt, encryptJson } from "@/lib/crypto";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";
import { quotaStatus } from "@/lib/quota";
import { extractResume } from "@/lib/extract";
import { AiError, runAnalysis, runGeneration } from "@/lib/ai";
import { computeScoring, unsupportedNumbers } from "@/lib/scoring";
import { getAnalysis, getResumeText, isUuid, type StoredAnalysis, type StoredGeneration } from "@/lib/data";
import { LOCALE_COOKIE } from "@/lib/i18n";
import type { Dict } from "@/lib/i18n/fr";
import type { GenerationKind, Lang, Market } from "@/lib/ai/schemas";

export type FormState = { error?: keyof Dict["errors"] } | null;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Hash factice : la vérification prend le même temps que le compte existe ou non.
let dummyHash: Promise<string> | null = null;
const RETENTION_DAYS = Number(process.env.RETENTION_DAYS ?? 180);

async function clientIp() {
  return ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
}

// ── Authentification ─────────────────────────────────────────────────────────

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name").slice(0, 120);
  const password = String(fd.get("password") ?? "");
  if (!rateLimit(`reg:${await clientIp()}`, 10, 3600_000)) return { error: "rate" };
  if (!EMAIL_RE.test(email) || email.length > 200) return { error: "emailInvalid" };
  if (!name) return { error: "nameRequired" };
  if (password.length < 12 || password.length > 200) return { error: "passwordShort" };
  if (fd.get("consent_terms") !== "on" || fd.get("consent_ai") !== "on") return { error: "consentRequired" };

  const locale = (await cookies()).get(LOCALE_COOKIE)?.value === "en" ? "en" : "fr";
  const hash = await hashPassword(password);
  const user = await q1<{ id: string }>(
    `INSERT INTO users (email, name, password_hash, locale) VALUES ($1,$2,$3,$4)
     ON CONFLICT (lower(email)) DO NOTHING RETURNING id`,
    [email, name, hash, locale],
  );
  if (!user) return { error: "emailTaken" };
  await q(
    `INSERT INTO consents (user_id, kind, version, granted)
     VALUES ($1,'terms_privacy',$2,true), ($1,'ai_processing',$2,true)`,
    [user.id, CONSENT_VERSION],
  );
  await createSession(user.id);
  redirect("/app");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const ip = await clientIp();
  if (!rateLimit(`login:${ip}`, 20, 900_000) || !rateLimit(`login:${email}`, 6, 900_000)) return { error: "rate" };
  const user = await q1<{ id: string; password_hash: string; locale: string }>(
    "SELECT id, password_hash, locale FROM users WHERE lower(email) = $1",
    [email],
  );
  const ok = await verifyPassword(password, user?.password_hash ?? (await (dummyHash ??= hashPassword("cap-candidature-dummy"))));
  if (!user || !ok) return { error: "credentials" };
  await q("UPDATE users SET last_login_at = now() WHERE id = $1", [user.id]);
  await createSession(user.id);
  redirect("/app");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function setLocaleAction(fd: FormData) {
  const locale = str(fd, "locale") === "en" ? "en" : "fr";
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86400, sameSite: "lax" });
  revalidatePath("/", "layout");
}

// ── Analyse ──────────────────────────────────────────────────────────────────

const aiErrorKey = (e: unknown): keyof Dict["errors"] =>
  e instanceof AiError ? (`ai_${e.code}` as keyof Dict["errors"]) : "generic";

export async function createAnalysisAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await quotaStatus(user)).ok) return { error: "quota" };

  const job = str(fd, "job");
  if (job.length < 200) return { error: "jobShort" };
  if (job.length > 30_000) return { error: "jobLong" };
  const market = (["ca", "fr", "intl"].includes(str(fd, "market")) ? str(fd, "market") : "ca") as Market;
  const lang = (str(fd, "lang") === "en" ? "en" : "fr") as Lang;

  let resumeId = str(fd, "resume_id");
  let cvText: string | null = null;
  let createdResume = false;
  const file = fd.get("file");
  if (file instanceof File && file.size > 0) {
    // Le fichier n'est lu qu'en mémoire : il n'est jamais écrit sur disque ni en base.
    const extracted = await extractResume(Buffer.from(await file.arrayBuffer()));
    if (!extracted.ok) return { error: extracted.error };
    cvText = extracted.text;
    const row = await q1<{ id: string }>(
      `INSERT INTO resumes (user_id, filename, kind, char_count, text_enc, expires_at)
       VALUES ($1,$2,$3,$4,$5, now() + make_interval(days => $6)) RETURNING id`,
      [user.id, file.name.slice(0, 200), extracted.kind, cvText.length, encrypt(cvText), RETENTION_DAYS],
    );
    resumeId = row!.id;
    createdResume = true;
  } else if (isUuid(resumeId)) {
    cvText = await getResumeText(user.id, resumeId);
  }
  if (!cvText) return { error: "noResume" };

  let id: string;
  try {
    const { result, provider, model } = await runAnalysis(cvText, job, lang, market);
    const scoring = computeScoring(result, cvText);
    const stored: StoredAnalysis = { result, scoring };
    const row = await q1<{ id: string }>(
      `INSERT INTO analyses (user_id, resume_id, job_title, company, market, lang, score, provider, model, job_text_enc, result_enc)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [
        user.id,
        resumeId,
        result.job.title.slice(0, 200) || "—",
        result.job.company.slice(0, 200),
        market,
        lang,
        scoring.score,
        provider,
        model,
        encrypt(job),
        encryptJson(stored),
      ],
    );
    id = row!.id;
  } catch (e) {
    // Un CV importé pour une analyse qui échoue reste disponible pour un nouvel essai.
    if (!(e instanceof AiError)) console.error("[analysis]", e);
    if (createdResume) revalidatePath("/app");
    return { error: aiErrorKey(e) };
  }
  redirect(`/app/analyses/${id}`);
}

export async function generateAction(fd: FormData) {
  const user = await requireUser();
  const analysisId = str(fd, "analysis_id");
  const kind = str(fd, "kind") as GenerationKind;
  if (!["optimized_cv", "cover_letter", "interview_prep"].includes(kind)) redirect("/app");
  const a = await getAnalysis(user.id, analysisId);
  if (!a) redirect("/app");
  const back = `/app/analyses/${a.meta.id}`;
  if (!(await quotaStatus(user)).ok) redirect(`${back}?error=quota`);
  const cv = await getResumeText(user.id, a.meta.resume_id);
  if (!cv) redirect(`${back}?error=noResume`);

  let id: string;
  try {
    const { content, provider } = await runGeneration(kind, cv, a.jobText(), a.stored.result, a.meta.lang, a.meta.market);
    // Garde-fou anti-invention : tout nombre absent du CV d'origine est signalé.
    const numbers = kind === "interview_prep" ? [] : unsupportedNumbers(JSON.stringify(content), cv + "\n" + a.jobText());
    const stored: StoredGeneration = { content, numbers };
    const row = await q1<{ id: string }>(
      "INSERT INTO generations (user_id, analysis_id, kind, provider, content_enc) VALUES ($1,$2,$3,$4,$5) RETURNING id",
      [user.id, a.meta.id, kind, provider, encryptJson(stored)],
    );
    id = row!.id;
  } catch (e) {
    if (!(e instanceof AiError)) console.error("[generation]", e);
    redirect(`${back}?error=${aiErrorKey(e)}`);
  }
  redirect(`/app/documents/${id}`);
}

export async function deleteAnalysisAction(fd: FormData) {
  const user = await requireUser();
  await q("DELETE FROM analyses WHERE id = $1 AND user_id = $2", [str(fd, "id"), user.id]);
  redirect("/app");
}

export async function deleteResumeAction(fd: FormData) {
  const user = await requireUser();
  await q("DELETE FROM resumes WHERE id = $1 AND user_id = $2", [str(fd, "id"), user.id]);
  await audit(user, "user.delete_resume", user.id);
  revalidatePath("/app");
}

export async function deleteGenerationAction(fd: FormData) {
  const user = await requireUser();
  const row = await q1<{ analysis_id: string }>(
    "DELETE FROM generations WHERE id = $1 AND user_id = $2 RETURNING analysis_id",
    [str(fd, "id"), user.id],
  );
  redirect(row ? `/app/analyses/${row.analysis_id}` : "/app");
}

// ── Suivi des candidatures ───────────────────────────────────────────────────

const STATUSES = ["to_apply", "applied", "interview", "offer", "rejected", "withdrawn"];
const dateOrNull = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
const safeUrl = (s: string) => (/^https?:\/\//i.test(s) ? s.slice(0, 500) : "");

export async function trackAnalysisAction(fd: FormData) {
  const user = await requireUser();
  const a = await getAnalysis(user.id, str(fd, "analysis_id"));
  if (!a) redirect("/app");
  const exists = await q1("SELECT 1 FROM applications WHERE user_id = $1 AND analysis_id = $2", [user.id, a.meta.id]);
  if (!exists)
    await q("INSERT INTO applications (user_id, analysis_id, company, title) VALUES ($1,$2,$3,$4)", [
      user.id,
      a.meta.id,
      a.meta.company || "—",
      a.meta.job_title,
    ]);
  redirect("/app/applications");
}

export async function addApplicationAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const company = str(fd, "company").slice(0, 200);
  const title = str(fd, "title").slice(0, 200);
  if (!company || !title) return { error: "required" };
  await q(
    `INSERT INTO applications (user_id, company, title, location, url, status, applied_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      user.id,
      company,
      title,
      str(fd, "location").slice(0, 200),
      safeUrl(str(fd, "url")),
      STATUSES.includes(str(fd, "status")) ? str(fd, "status") : "to_apply",
      dateOrNull(str(fd, "applied_at")),
    ],
  );
  revalidatePath("/app/applications");
  return null;
}

export async function updateApplicationAction(fd: FormData) {
  const user = await requireUser();
  const notes = str(fd, "notes").slice(0, 5000);
  await q(
    `UPDATE applications SET status = $3, applied_at = $4, next_action = $5, next_action_at = $6,
            notes_enc = $7, updated_at = now()
     WHERE id = $1 AND user_id = $2`,
    [
      str(fd, "id"),
      user.id,
      STATUSES.includes(str(fd, "status")) ? str(fd, "status") : "to_apply",
      dateOrNull(str(fd, "applied_at")),
      str(fd, "next_action").slice(0, 300),
      dateOrNull(str(fd, "next_action_at")),
      notes ? encrypt(notes) : null,
    ],
  );
  revalidatePath("/app/applications");
}

export async function deleteApplicationAction(fd: FormData) {
  const user = await requireUser();
  await q("DELETE FROM applications WHERE id = $1 AND user_id = $2", [str(fd, "id"), user.id]);
  revalidatePath("/app/applications");
}

// ── Compte, consentement, suppression ────────────────────────────────────────

export async function setSharingAction(fd: FormData) {
  const user = await requireUser();
  const granted = str(fd, "granted") === "true";
  await q("UPDATE users SET advisor_sharing = $2 WHERE id = $1", [user.id, granted]);
  await q("INSERT INTO consents (user_id, kind, version, granted) VALUES ($1,'advisor_sharing',$2,$3)", [
    user.id,
    CONSENT_VERSION,
    granted,
  ]);
  revalidatePath("/app/account");
}

export async function deleteAllDocumentsAction() {
  const user = await requireUser();
  await q("DELETE FROM resumes WHERE user_id = $1", [user.id]);
  await audit(user, "user.delete_all_documents", user.id);
  revalidatePath("/app");
  redirect("/app/account?saved=1");
}

export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const row = await q1<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [user.id]);
  if (!row || !(await verifyPassword(String(fd.get("password") ?? ""), row.password_hash))) return { error: "passwordWrong" };
  await audit(null, "user.delete_account", user.id);
  await q("DELETE FROM users WHERE id = $1", [user.id]); // cascade : sessions, CV, analyses, documents, candidatures, consentements
  (await cookies()).delete("cc_session");
  redirect("/");
}

// ── Administration ───────────────────────────────────────────────────────────

export async function adminDeleteUserAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "id");
  if (!isUuid(id) || id === admin.id) redirect("/admin");
  const target = await q1<{ role: string }>("SELECT role FROM users WHERE id = $1", [id]);
  if (target && target.role !== "admin") {
    await q("DELETE FROM users WHERE id = $1", [id]);
    await audit(admin, "admin.delete_user", id);
  }
  redirect("/admin");
}
