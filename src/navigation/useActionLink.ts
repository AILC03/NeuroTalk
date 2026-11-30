import { useState } from "react";
import { takeActionLink, type ActionLink } from "./actionLink";

/**
 * Captura `?verify=`/`?reset=` una sola vez y limpia la URL inmediatamente.
 * El token vive solo en memoria: no se guarda en el hash, en storage ni en history.state.
 */
export function useActionLink() {
  const [link, setLink] = useState<ActionLink | null>(() => {
    if (typeof window === "undefined" || typeof window.history?.replaceState !== "function") return null;
    return takeActionLink(window.location, (url) => window.history.replaceState(null, "", url));
  });
  return { link, dismiss: () => setLink(null) };
}
