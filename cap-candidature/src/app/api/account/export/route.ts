import { getCurrentUser } from "@/lib/auth";
import { decrypt, decryptJson } from "@/lib/crypto";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

// Droit d'accès et de portabilité : l'intégralité des données du compte, en clair, en JSON.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const [resumes, analyses, generations, applications, consents] = await Promise.all([
    q("SELECT id, filename, kind, created_at, expires_at, text_enc FROM resumes WHERE user_id = $1", [user.id]),
    q("SELECT id, resume_id, job_title, company, market, lang, score, provider, model, created_at, job_text_enc, result_enc FROM analyses WHERE user_id = $1", [user.id]),
    q("SELECT id, analysis_id, kind, provider, created_at, content_enc FROM generations WHERE user_id = $1", [user.id]),
    q("SELECT id, analysis_id, company, title, location, url, status, applied_at, next_action, next_action_at, notes_enc, created_at, updated_at FROM applications WHERE user_id = $1", [user.id]),
    q("SELECT kind, version, granted, created_at FROM consents WHERE user_id = $1 ORDER BY created_at", [user.id]),
  ]);
  const data = {
    exported_at: new Date().toISOString(),
    account: { name: user.name, email: user.email, locale: user.locale, plan: user.plan, advisor_sharing: user.advisor_sharing, created_at: user.created_at },
    resumes: resumes.map(({ text_enc, ...r }) => ({ ...r, text: decrypt(text_enc) })),
    analyses: analyses.map(({ job_text_enc, result_enc, ...a }) => ({ ...a, job_text: decrypt(job_text_enc), ...decryptJson<object>(result_enc) })),
    documents: generations.map(({ content_enc, ...g }) => ({ ...g, ...decryptJson<object>(content_enc) })),
    applications: applications.map(({ notes_enc, ...p }) => ({ ...p, notes: notes_enc ? decrypt(notes_enc) : "" })),
    consents,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cap-candidature-export.json"',
      "Cache-Control": "no-store",
    },
  });
}
