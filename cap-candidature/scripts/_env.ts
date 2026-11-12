// Charge .env pour les scripts CLI (Next.js le fait seul pour l'application).
try {
  process.loadEnvFile(".env");
} catch {
  /* pas de .env : on s'appuie sur l'environnement */
}
