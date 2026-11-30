import type { FeedbackStatus, Provider } from "../../lib/types";

export const pendingFeedback: readonly FeedbackStatus[] = ["PENDING", "PROCESSING"];

export function isPendingFeedback(status: string | undefined): boolean {
  return Boolean(status && (pendingFeedback as readonly string[]).includes(status));
}

/**
 * El backend marca `NOT_AVAILABLE` al crear y al cerrar cualquier práctica: en las
 * simuladas es definitivo y en las de Gemini significa «todavía no se solicitó».
 * Por eso la elegibilidad depende del proveedor, no solo del estado.
 */
export function canRequestFeedback(status: string | undefined, provider: Provider): boolean {
  if (provider === "SIMULATED") return false;
  return status === "NOT_REQUESTED" || status === "NOT_AVAILABLE";
}

export function canRetryFeedback(status: string | undefined): boolean {
  return status === "FAILED";
}

/** Explicación solo cuando la retroalimentación no puede existir por diseño. */
export function feedbackUnavailableBecauseSimulated(status: string | undefined, provider: Provider): boolean {
  return provider === "SIMULATED" && status === "NOT_AVAILABLE";
}

export function feedbackStatusLabel(status: string | undefined, provider: Provider): string {
  switch (status) {
    case "READY": return "Disponible";
    case "PENDING":
    case "PROCESSING": return "En proceso";
    case "FAILED": return "Falló";
    case "INSUFFICIENT": return "Sin participación suficiente";
    case "NOT_AVAILABLE": return provider === "SIMULATED" ? "No disponible" : "Sin solicitar";
    default: return "Sin solicitar";
  }
}
