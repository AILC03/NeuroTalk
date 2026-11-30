export type ActionLink =
  | { kind: "verify"; token: string }
  | { kind: "reset"; token: string }
  | { kind: "conflict"; reason: "both" | "repeated" };

function values(search: string) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return { params, verify: params.getAll("verify"), reset: params.getAll("reset") };
}
function usable(list: string[]) {
  return list.map((value) => value.trim()).filter((value) => value.length > 0);
}

/**
 * Interpreta `?verify=` y `?reset=` sin consumir nada por sí mismo.
 * Ambos parámetros o uno repetido se rechazan: no se adivina cuál usar.
 */
export function parseActionLink(search: string): ActionLink | null {
  const { verify, reset } = values(search);
  const verifyValues = usable(verify);
  const resetValues = usable(reset);
  if (verifyValues.length > 0 && resetValues.length > 0) return { kind: "conflict", reason: "both" };
  if (verifyValues.length > 1 || resetValues.length > 1) return { kind: "conflict", reason: "repeated" };
  if (verifyValues.length === 1) return { kind: "verify", token: verifyValues[0]! };
  if (resetValues.length === 1) return { kind: "reset", token: resetValues[0]! };
  return null;
}

export function hasActionParams(search: string) {
  const { params } = values(search);
  return params.has("verify") || params.has("reset");
}

export interface LinkLocation { search: string; pathname: string; hash: string }

/**
 * Captura el enlace y retira los parámetros de la URL antes de mostrar la pantalla.
 * Devuelve `null` si no había nada; `hasActionParams` distingue un enlace vacío.
 */
export function takeActionLink(location: LinkLocation, replace: (url: string) => void): ActionLink | null {
  if (!hasActionParams(location.search)) return null;
  const link = parseActionLink(location.search);
  replace(`${location.pathname}${location.hash}`);
  return link;
}
