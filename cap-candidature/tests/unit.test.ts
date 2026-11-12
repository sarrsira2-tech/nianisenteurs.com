import { test } from "node:test";
import assert from "node:assert/strict";
import { computeScoring, evidenceFound, normalize, unsupportedNumbers } from "../src/lib/scoring";
import type { AnalysisResult } from "../src/lib/ai/schemas";

process.env.DATA_ENCRYPTION_KEY ??= Buffer.alloc(32, 7).toString("base64");

const req = (importance: string, status: string, cv_evidence = "") =>
  ({ label: "x", category: "other", importance, status, job_evidence: "", cv_evidence, comment: "" }) as AnalysisResult["requirements"][number];
const result = (requirements: AnalysisResult["requirements"]) =>
  ({ job: { title: "", company: "", summary: "" }, requirements, strengths: [], recommendations: [], missing_keywords: [], format_observations: [], cautions: [] }) as AnalysisResult;

const CV = "Recrutement complet de 45 postes par an\nGestion de la paie pour 120 personnes — Workday";

test("indice : formule pondérée", () => {
  const s = computeScoring(
    result([
      req("essential", "demonstrated", "Recrutement complet de 45 postes"),
      req("important", "partial", "Workday"),
      req("nice_to_have", "absent"),
    ]),
    CV,
  );
  // (3×1 + 2×0,5 + 1×0) / 6 = 4/6
  assert.equal(s.earned, 4);
  assert.equal(s.total, 6);
  assert.equal(s.score, 67);
  assert.equal(s.unverified, 0);
});

test("indice : une citation introuvable plafonne « démontrée » à 0,5", () => {
  const s = computeScoring(result([req("essential", "demonstrated", "Dix ans de direction d'équipe")]), CV);
  assert.equal(s.items[0].verified, false);
  assert.equal(s.items[0].capped, true);
  assert.equal(s.score, 50);
});

test("indice : aucune exigence → 0, sans division par zéro", () => {
  assert.equal(computeScoring(result([]), CV).score, 0);
});

test("vérification des citations : accents, casse, césures, ellipses", () => {
  const cv = normalize("Gestion du système de suivi des candi-\ndatures Workday Recruiting");
  assert.ok(evidenceFound(cv, "gestion du SYSTEME de suivi des candidatures"));
  assert.ok(evidenceFound(cv, "Gestion du système … Workday Recruiting"));
  assert.ok(!evidenceFound(cv, "Gestion de projets agiles"));
  assert.ok(!evidenceFound(cv, ""));
});

test("nombres non attestés par le CV", () => {
  assert.deepEqual(unsupportedNumbers("45 postes, hausse de 30 %, 120 personnes, 1 500 dossiers", CV), ["30", "1 500"]);
});

test("chiffrement : aller-retour et détection d'altération", async () => {
  const { decrypt, encrypt } = await import("../src/lib/crypto");
  const c = encrypt("Texte de CV — données sensibles");
  assert.notEqual(c, encrypt("Texte de CV — données sensibles")); // IV aléatoire
  assert.equal(decrypt(c), "Texte de CV — données sensibles");
  const tampered = c.slice(0, -4) + (c.endsWith("AAAA") ? "BBBB" : "AAAA");
  assert.throws(() => decrypt(tampered));
});

test("extraction : signature binaire, pas extension", async () => {
  const { extractResume } = await import("../src/lib/extract");
  assert.deepEqual(await extractResume(Buffer.from("pas un pdf")), { ok: false, error: "unsupported" });
  assert.deepEqual(await extractResume(Buffer.alloc(6 * 1024 * 1024)), { ok: false, error: "too_large" });
});
