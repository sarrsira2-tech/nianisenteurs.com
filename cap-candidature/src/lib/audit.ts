import { q } from "./db";
import type { User } from "./auth";

export async function audit(actor: User | null, action: string, targetUserId: string | null, detail = "") {
  await q(
    "INSERT INTO audit_log (actor_id, actor_email, target_user_id, action, detail) VALUES ($1,$2,$3,$4,$5)",
    [actor?.id ?? null, actor?.email ?? "", targetUserId, action, detail.slice(0, 500)],
  );
}
