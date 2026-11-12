import { q1 } from "./db";
import type { User } from "./auth";

// Plafond mensuel d'appels IA par compte : maîtrise des coûts aujourd'hui,
// point d'accroche des forfaits commerciaux demain (colonne users.plan).
const PLAN_LIMITS: Record<string, number> = {
  free: Number(process.env.MONTHLY_AI_QUOTA ?? 30),
};

export async function quotaStatus(user: User) {
  const limit = user.role === "admin" ? Infinity : (PLAN_LIMITS[user.plan] ?? PLAN_LIMITS.free);
  const row = await q1<{ n: string }>(
    `SELECT (SELECT count(*) FROM analyses WHERE user_id=$1 AND created_at >= date_trunc('month', now()))
          + (SELECT count(*) FROM generations WHERE user_id=$1 AND created_at >= date_trunc('month', now())) AS n`,
    [user.id],
  );
  const used = Number(row?.n ?? 0);
  return { used, limit, ok: used < limit };
}
