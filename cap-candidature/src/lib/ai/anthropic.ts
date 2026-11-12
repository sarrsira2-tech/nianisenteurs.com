import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

export class AiError extends Error {
  constructor(public code: "auth" | "rate_limit" | "refusal" | "truncated" | "network" | "invalid" | "unknown") {
    super(code);
  }
}

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;

export async function callStructured<S extends z.ZodType>(
  schema: S,
  system: string,
  user: string,
): Promise<z.infer<S>> {
  client ??= new Anthropic({ timeout: 5 * 60_000, maxRetries: 2 });
  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 20_000,
      // Si le modèle principal décline une requête, l'API la rejoue côté serveur
      // sur un modèle de repli au lieu d'échouer.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
      system,
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal") throw new AiError("refusal");
    if (res.stop_reason === "max_tokens") throw new AiError("truncated");
    if (!res.parsed_output) throw new AiError("invalid");
    return res.parsed_output as z.infer<S>;
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
      throw new AiError("auth");
    if (e instanceof Anthropic.RateLimitError) throw new AiError("rate_limit");
    if (e instanceof Anthropic.APIConnectionError) throw new AiError("network");
    if (e instanceof Anthropic.APIError) {
      console.error("[ai] API error", e.status, e.message);
      throw new AiError(e.status && e.status >= 500 ? "network" : "invalid");
    }
    console.error("[ai] unexpected error", e);
    throw new AiError("unknown");
  }
}
