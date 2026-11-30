import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { CreatePractice, FeedbackView, Message, Page, Practice, PracticeFilters, PracticeResult, Provider, Reply, Scenario, SentMessage, Statistics, UserConsent } from "./types";
import { clearPendingSends, uncertainSends } from "./pending";
import { ApiError, createHttpClient } from "./http";
import { createSession } from "./session";
import { createSessionCoordinator } from "./sessionCoordinator";
import type { Acceptances, ConsentType } from "./types";
export { ApiError } from "./http";

export interface User {
  id: string;
  displayName: string;
  email: string;
  timeZone: string;
  emailVerifiedAt: string | null;
  /** Presente en `GET /users/me`; registro y PATCH no lo devuelven. */
  consents?: UserConsent[];
}
interface Tokens { accessToken: string; expiresIn: number; refreshToken?: string }

const web = Platform.OS === "web";
const configuredBase = process.env.EXPO_PUBLIC_API_URL ?? (web ? "http://127.0.0.1:3000/api/v1" : "http://10.0.2.2:3000/api/v1");
const base = (() => {
  const value = configuredBase.replace(/\/$/, "");
  try {
    const url = new URL(value);
    if (url.pathname === "" || url.pathname === "/") url.pathname = "/api/v1";
    url.hash = "";
    url.search = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return value;
  }
})();
const http = createHttpClient({ baseUrl: base, web });
const refreshKey = "neurotalk.refresh";
export type SessionEndReason = "logout" | "expired" | "deleted" | "reset";
const expiredListeners = new Set<(reason?: SessionEndReason) => void>();
export function onSessionExpired(listener: (reason?: SessionEndReason) => void) {
  expiredListeners.add(listener);
  return () => { expiredListeners.delete(listener); };
}

/** Coordinación entre pestañas: solo exclusión al renovar y avisos sin credenciales. */
const coordinator = createSessionCoordinator();
const session = createSession({
  web,
  request: (path, method, body, token) => http(path, method, body, token),
  exclusive: (task) => coordinator.exclusive(task),
  store: web ? undefined : {
    read: async () => (await SecureStore.getItemAsync(refreshKey)) ?? undefined,
    write: (value) => SecureStore.setItemAsync(refreshKey, value),
    clear: () => SecureStore.deleteItemAsync(refreshKey),
  },
  onClear: clearPendingSends,
  onExpired: () => { expiredListeners.forEach((listener) => listener("expired")); coordinator.broadcast("expired"); },
});
// La sesión terminó en otra pestaña: descartar el estado local, sin reenviar el aviso.
coordinator.subscribe((reason) => {
  void session.clear().then(() => expiredListeners.forEach((listener) => listener(reason)));
});

/** Avisa a las demás pestañas que la sesión ya no debe usarse. */
export function notifySessionEnded(reason: SessionEndReason) { coordinator.broadcast(reason); }

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  return http<T>(path, method, body, undefined);
}

const authorized = session.authorized;
async function refresh() { return session.refresh(); }

export async function clearLocalSession() { await session.clear(); }

export const api = {
  health: () => request<{ status: string; mode: string }>("/health"),
  register: (displayName: string, email: string, password: string, acceptances: Acceptances) => request<{ user: User }>("/auth/register", "POST", { displayName, email, password, acceptances }),
  async login(email: string, password: string) {
    const result = await request<Tokens & { user: User }>("/auth/login", "POST", { email, password, platform: web ? "web" : "android" });
    await session.save(result);
    return result.user;
  },
  async restore(): Promise<User | null> {
    try { await refresh(); return await authorized<User>("/users/me"); }
    catch (error) {
      if (error instanceof ApiError && error.status === 401) { await clearLocalSession(); return null; }
      throw error;
    }
  },
  me: () => authorized<User>("/users/me"),
  updateProfile: (displayName: string) => authorized<User>("/users/me", "PATCH", { displayName }),
  async logout() { await authorized<void>("/auth/logout", "POST"); await clearLocalSession(); notifySessionEnded("logout"); },
  async deleteAccount(password: string) { await authorized<void>("/users/me", "DELETE", { password }); await clearLocalSession(); notifySessionEnded("deleted"); },
  scenarios: () => authorized<Page<Scenario>>("/scenarios"),
  scenario: (id: string) => authorized<Scenario>(`/scenarios/${id}`),
  createPractice: (input: CreatePractice) => authorized<Practice>("/practices", "POST", input),
  practice: (id: string) => authorized<Practice>(`/practices/${id}`),
  practices: (options: PracticeFilters & { cursor?: string; limit?: number } = {}) => {    const params = new URLSearchParams({ limit: String(options.limit ?? 20) });
    for (const [key, value] of Object.entries(options)) {
      if (key !== "limit" && value !== undefined && value !== "") params.set(key, String(value));
    }
    return authorized<Page<Practice>>(`/practices?${params}`);
  },
  async messages(id: string): Promise<Message[]> {
    const items: Message[] = [];
    let cursor: string | null = null;
    do {
      const page: Page<Message> = await authorized(`/practices/${id}/messages?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
      items.push(...page.items); cursor = page.nextCursor;
    } while (cursor);
    return items;
  },
  sendMessage: (id: string, input: { clientMessageId: string; content: string }) => authorized<{ message: SentMessage; replyOperationId: string; practice: Practice }>(`/practices/${id}/messages`, "POST", input),
  reply: (id: string, operationId: string) => authorized<Reply & { message: Message | null }>(`/practices/${id}/replies/${operationId}`),
  retryReply: (id: string, operationId: string) => authorized<Reply>(`/practices/${id}/replies/${operationId}/retry`, "POST"),
  pause: (id: string, reason: "USER_REQUEST" | "LEFT_CHAT" = "USER_REQUEST") => authorized<Practice>(`/practices/${id}/pause`, "POST", { reason }),
  resume: (id: string) => authorized<Practice>(`/practices/${id}/resume`, "POST"),
  finish: (id: string) => authorized<Practice>(`/practices/${id}/finish`, "POST"),
  async deletePractice(id: string) { await authorized<void>(`/practices/${id}`, "DELETE"); uncertainSends.delete(id); },
  result: (id: string) => authorized<PracticeResult>(`/practices/${id}/result`),
  requestFeedback: (id: string) => authorized<FeedbackView>(`/practices/${id}/feedback`, "POST"),
  retryFeedback: (id: string) => authorized<FeedbackView>(`/practices/${id}/feedback/retry`, "POST"),
  // Correo: las confirmaciones son públicas; la solicitud de verificación exige sesión.
  requestVerification: () => authorized<void>("/auth/verification/request", "POST"),
  confirmVerification: (token: string) => request<void>("/auth/verification/confirm", "POST", { token }),
  requestPasswordReset: (email: string) => request<{ message?: string }>("/auth/password-reset/request", "POST", { email }),
  confirmPasswordReset: (token: string, newPassword: string) => request<void>("/auth/password-reset/confirm", "POST", { token, newPassword }),
  revokeConsent: (type: ConsentType) => authorized<void>(`/users/me/consents/${type}`, "DELETE"),
  statistics: (options: { provider: Provider; from?: string; to?: string }) => {
    const params = new URLSearchParams({ provider: options.provider });
    if (options.from) params.set("from", options.from);
    if (options.to) params.set("to", options.to);
    return authorized<Statistics>(`/statistics?${params}`);
  },
};
