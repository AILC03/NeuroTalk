import type { CreatePractice, Difficulty } from "../../lib/types";

/**
 * Carga de creación de práctica. El proveedor lo decide el servidor: nunca se envía.
 * Se recortan los textos y se omiten los campos vacíos para que el reintento con el
 * mismo `clientRequestId` coincida exactamente con la solicitud original.
 */
export function createPracticeInput(input: {
  clientRequestId: string; scenarioId: string; difficulty: Difficulty; context: Record<string, string>;
}): CreatePractice {
  const customContext = Object.fromEntries(
    Object.entries(input.context)
      .map(([key, value]) => [key, value.trim()] as const)
      .filter(([, value]) => value.length > 0),
  );
  return { clientRequestId: input.clientRequestId, scenarioId: input.scenarioId, difficulty: input.difficulty, customContext };
}

/** Errores de creación que exigen acción del usuario antes de reintentar. */
export function creationErrorKind(code: string | undefined): "consent" | "limit" | "conflict" | null {
  if (code === "AI_CONSENT_REQUIRED") return "consent";
  if (code === "PRACTICE_LIMIT_REACHED") return "limit";
  if (code === "IDEMPOTENCY_CONFLICT") return "conflict";
  return null;
}
