import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api, onSessionExpired, type User } from "../../lib/api";
import { resetWebRoute } from "../../navigation/location";
import { restoreNotice, sessionEndedNotice } from "./notice";

interface Session {
  user: User | null; initializing: boolean; notice: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  update: (name: string) => Promise<void>;
  remove: (password: string) => Promise<void>;
  /** Vuelve a leer el perfil (por ejemplo, tras verificar el correo). */
  refresh: () => Promise<User | null>;
  clearNotice: () => void;
}
const Context = createContext<Session | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [notice, setNotice] = useState("");
  /** Cambia al iniciar o cerrar sesión: descarta respuestas de una identidad anterior. */
  const generation = useRef(0);
  const apply = useCallback((value: User | null, expected: number) => {
    if (generation.current === expected) setUser(value);
  }, []);

  useEffect(() => {
    let mounted = true;
    const expected = generation.current;
    void api.restore()
      .then((value) => { if (mounted) apply(value, expected); })
      .catch((error: unknown) => { if (mounted && generation.current === expected) setNotice(restoreNotice(error)); })
      .finally(() => { if (mounted) setInitializing(false); });
    const unsubscribe = onSessionExpired((reason) => {
      if (!mounted) return;
      generation.current += 1;
      resetWebRoute();
      setUser(null);
      setNotice(sessionEndedNotice(reason));
    });
    return () => { mounted = false; unsubscribe(); };
  }, [apply]);

  return <Context.Provider value={{ user, initializing, notice,
    async login(email, password) {
      const expected = ++generation.current;
      const value = await api.login(email, password);
      apply(value, expected);
      if (generation.current === expected) setNotice("");
    },
    async logout() {
      await api.logout();
      generation.current += 1;
      resetWebRoute(); setUser(null); setNotice("");
    },
    async update(name) {
      const expected = generation.current;
      await api.updateProfile(name);
      // El PATCH no devuelve consentimientos: se relee el perfil completo.
      const value = await api.me();
      apply(value, expected);
    },
    async remove(password) {
      await api.deleteAccount(password);
      generation.current += 1;
      resetWebRoute(); setUser(null); setNotice("Tu cuenta y sus datos asociados fueron eliminados.");
    },
    async refresh() {
      const expected = generation.current;
      try {
        const value = await api.me();
        apply(value, expected);
        return generation.current === expected ? value : null;
      } catch (failure) {
        if (generation.current === expected) throw failure;
        return null;
      }
    },
    clearNotice() { setNotice(""); },
  }}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error("AuthProvider requerido"); return value; }
