import type { SessionEndReason } from "../../lib/api";

/** Texto para el acceso cuando la sesión terminó; distingue quién la cerró. */
export function sessionEndedNotice(reason?: SessionEndReason): string {
  switch (reason) {
    case "logout": return "Se cerró la sesión desde otra pestaña. Inicia sesión nuevamente.";
    case "deleted": return "La cuenta se eliminó desde otra pestaña. Si fue un error, contacta al responsable.";
    case "reset": return "La contraseña cambió y las sesiones anteriores se cerraron. Inicia sesión con la nueva contraseña.";
    case "expired":
    default: return "Tu sesión venció. Inicia sesión nuevamente.";
  }
}

/** Mensaje seguro cuando falla la restauración sin ser una sesión vencida. */
export function restoreNotice(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "No se pudo recuperar la sesión. Revisa la conexión e intenta de nuevo.";
}
