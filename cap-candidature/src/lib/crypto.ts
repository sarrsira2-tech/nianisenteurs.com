import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Chiffrement applicatif AES-256-GCM des contenus sensibles (texte de CV, offre,
// analyses, documents générés, notes). La clé vit hors de la base de données :
// une fuite de la base seule ne révèle pas les contenus.

function key(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY;
  if (!raw) throw new Error("DATA_ENCRYPTION_KEY manquante (32 octets en base64).");
  const k = Buffer.from(raw, "base64");
  if (k.length !== 32) throw new Error("DATA_ENCRYPTION_KEY doit décoder en 32 octets exactement.");
  return k;
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return "v1:" + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}

export function decrypt(payload: string): string {
  if (!payload.startsWith("v1:")) throw new Error("Format de données chiffrées inconnu.");
  const buf = Buffer.from(payload.slice(3), "base64");
  const d = createDecipheriv("aes-256-gcm", key(), buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
}

export const encryptJson = (v: unknown) => encrypt(JSON.stringify(v));
export const decryptJson = <T>(payload: string) => JSON.parse(decrypt(payload)) as T;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
