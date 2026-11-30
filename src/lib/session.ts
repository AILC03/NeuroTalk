import { ApiError } from "./http";

export interface SessionTokens { accessToken: string; expiresIn: number; refreshToken?: string }

/** Almacenamiento del refresh fuera de la web (almacenamiento seguro del dispositivo). */
export interface TokenStore {
  read(): Promise<string | undefined>;
  write(value: string): Promise<void>;
  clear(): Promise<void>;
}

export interface SessionDeps {
  /** En web el refresh viaja en cookie; en otras plataformas se envía en el cuerpo. */
  web: boolean;
  request: <T>(path: string, method?: string, body?: unknown, accessToken?: string) => Promise<T>;
  store?: TokenStore;
  /** Serializa la renovación con otras pestañas cuando el navegador lo permite. */
  exclusive?: <T>(task: () => Promise<T>) => Promise<T>;
  /** Se invoca al limpiar la sesión, para descartar estado privado en memoria. */
  onClear?: () => void;
  /** Se invoca solo cuando el servidor confirma que la sesión ya no es válida. */
  onExpired?: () => void;
}

/**
 * Sesión del cliente: access token solo en memoria, renovación única y descarte de
 * respuestas de una sesión anterior. La coordinación entre pestañas se añade en T07.
 */
export function createSession(deps: SessionDeps) {
  let accessToken: string | undefined;
  let renewal: Promise<void> | undefined;
  /** Generación de sesión: cambia al limpiar y descarta resultados anteriores. */
  let epoch = 0;
  const stale = (startedAt: number) => startedAt !== epoch;

  /** Guarda tokens solo si pertenecen a la generación vigente. */
  async function save(tokens: SessionTokens, startedAt = epoch) {
    if (stale(startedAt)) return false;
    if (!deps.web && tokens.refreshToken && deps.store) await deps.store.write(tokens.refreshToken);
    if (stale(startedAt)) return false;
    accessToken = tokens.accessToken;
    return true;
  }

  async function clear() {
    epoch += 1;
    accessToken = undefined;
    renewal = undefined;
    deps.onClear?.();
    if (!deps.web && deps.store) {
      // El estado en memoria ya quedó limpio aunque el almacenamiento falle.
      try { await deps.store.clear(); } catch { /* sin credenciales en memoria */ }
    }
  }

  /** Una sola renovación a la vez dentro de esta pestaña y, si se puede, entre pestañas. */
  function refresh(): Promise<void> {
    if (!renewal) {
      const startedAt = epoch;
      const run = async () => {
        const refreshToken = deps.web ? undefined : await deps.store?.read();
        if (stale(startedAt)) return;
        if (!deps.web && !refreshToken) throw new ApiError("Inicia sesión.", 401, "UNAUTHENTICATED");
        const tokens = await deps.request<SessionTokens>("/auth/refresh", "POST", {
          platform: deps.web ? "web" : "android", ...(refreshToken ? { refreshToken } : {}),
        });
        await save(tokens, startedAt);
      };
      const pending = deps.exclusive ? deps.exclusive(run) : run();
      const tracked = pending.finally(() => { if (renewal === tracked) renewal = undefined; });
      renewal = tracked;
    }
    return renewal;
  }

  /** Reintenta una sola vez tras renovar; conserva ruta, método y cuerpo. */
  async function authorized<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    try { return await deps.request<T>(path, method, body, accessToken); }
    catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      const startedAt = epoch;
      try {
        await refresh();
        if (stale(startedAt)) throw new ApiError("La sesión cambió. Inicia sesión nuevamente.", 401, "SESSION_CHANGED");
        return await deps.request<T>(path, method, body, accessToken);
      } catch (failure) {
        // Solo un 401 confirmado de la generación vigente cierra la sesión.
        if (failure instanceof ApiError && failure.status === 401 && !stale(startedAt)) {
          await clear();
          deps.onExpired?.();
        }
        throw failure;
      }
    }
  }

  return { authorized, refresh, save, clear, accessToken: () => accessToken };
}

export type Session = ReturnType<typeof createSession>;
