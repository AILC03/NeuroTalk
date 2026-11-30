import type { FallbackReason, Provider } from "../../lib/types";

const reasons: Record<FallbackReason, string> = {
  QUOTA: "se agotó la cuota del proveedor",
  RATE_LIMIT: "se alcanzó el límite de solicitudes",
  TIMEOUT: "el modelo tardó demasiado",
  EMPTY: "el modelo respondió vacío",
  ERROR: "el modelo no estaba disponible",
  DEGRADED: "la práctica ya estaba en modo de respaldo",
};

/** Etiqueta del proveedor declarado por el servidor, sin ocultar el respaldo. */
export function practiceOriginLabel(provider: Provider, fallbackMode: boolean) {
  if (provider === "SIMULATED") return "Simulada";
  return fallbackMode ? "Gemini con respaldo" : "Gemini";
}

/**
 * Aviso por respuesta. Devuelve `null` cuando la respuesta vino del modelo real,
 * para no añadir ruido en el caso normal.
 */
export function messageOriginLabel(provider: Provider | null, fallbackReason: FallbackReason | null): string | null {
  if (provider === "GEMINI") return null;
  if (provider === "SIMULATED") return fallbackReason ? "Respuesta simulada de respaldo" : "Respuesta simulada";
  return null;
}

export function fallbackReasonText(reason: FallbackReason): string {
  return reasons[reason] ?? "el modelo no estaba disponible";
}

/** Explicación para la interfaz; nunca afirma que el texto provino de Gemini. */
export function fallbackExplanation(reason: FallbackReason): string {
  return `Respuesta de respaldo: ${fallbackReasonText(reason)}.`;
}

export const fallbackModeNotice = "El resto de esta práctica usará el simulador; las respuestas no provendrán del modelo real.";
