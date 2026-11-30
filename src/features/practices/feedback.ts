import type { FeedbackStatus } from "../../lib/types";

export const pendingFeedback: readonly FeedbackStatus[] = ["PENDING", "PROCESSING"];

export function isPendingFeedback(status: string | undefined): boolean {
  return Boolean(status && (pendingFeedback as readonly string[]).includes(status));
}

/** Solo se ofrece solicitar cuando el servidor indica que aún no hay intento. */
export function canRequestFeedback(status: string | undefined): boolean {
  return status === "NOT_REQUESTED";
}

export function canRetryFeedback(status: string | undefined): boolean {
  return status === "FAILED";
}

export function feedbackStatusLabel(status: string | undefined): string {
  switch (status) {
    case "READY": return "Disponible";
    case "PENDING":
    case "PROCESSING": return "En proceso";
    case "FAILED": return "Falló";
    case "INSUFFICIENT": return "Sin participación suficiente";
    case "NOT_AVAILABLE": return "No disponible";
    default: return "Sin solicitar";
  }
}
