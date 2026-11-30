import type { Acceptances } from "../../lib/types";
export interface CredentialErrors { name?: string; email?: string; password?: string; acceptances?: string }
export type { Acceptances };
export const emptyAcceptances: Acceptances = { privacyNotice: false, aiProcessing: false, adultDeclaration: false };

export function utf8Length(value: string) {
  return Array.from(value).reduce((sum, character) => { const code = character.codePointAt(0)!; return sum + (code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4); }, 0);
}
function join(parts: string[]) {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}`;
}
/** Reglas de la nueva contraseña; el backend aplica las mismas sin recortar. */
export function validateNewPassword(password: string, confirmation: string): string | undefined {
  if (!password) return "Escribe tu nueva contraseña.";
  if (password.length < 12) return "Utiliza al menos 12 caracteres.";
  if (utf8Length(password) > 72) return "La contraseña supera los 72 bytes permitidos. Prueba con menos caracteres.";
  if (password !== confirmation) return "Las dos contraseñas no coinciden.";
  return undefined;
}

export function validateCredentials(input: { name: string; email: string; password: string; acceptances?: Acceptances }, register: boolean): CredentialErrors {
  const errors: CredentialErrors = {};
  if (register && (!input.name.trim() || input.name.trim().length > 80)) errors.name = "Escribe un nombre de entre 1 y 80 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) || input.email.trim().length > 254) errors.email = "Escribe un correo válido, por ejemplo usuario@example.test.";
  if (!input.password) errors.password = "Escribe tu contraseña.";
  else if (utf8Length(input.password) > 72) errors.password = "La contraseña supera los 72 bytes permitidos. Prueba con menos caracteres.";
  else if (register && input.password.length < 12) errors.password = "Utiliza al menos 12 caracteres para crear tu contraseña.";
  if (register) {
    const missing: string[] = [];
    if (!input.acceptances?.privacyNotice) missing.push("el aviso de privacidad");
    if (!input.acceptances?.aiProcessing) missing.push("el procesamiento con IA");
    if (!input.acceptances?.adultDeclaration) missing.push("la declaración de mayoría de edad");
    if (missing.length) errors.acceptances = `Para crear tu cuenta debes aceptar ${join(missing)}.`;
  }
  return errors;
}
