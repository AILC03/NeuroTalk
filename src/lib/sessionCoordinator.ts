/**
 * Coordinación de sesión entre pestañas del mismo origen.
 * Nunca transporta credenciales: solo avisa que la sesión terminó.
 */

export type SessionEndReason = "logout" | "expired" | "deleted" | "reset";

export interface SessionMessage { source: string; reason: SessionEndReason }

export interface TabLocks {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}
export interface TabChannel {
  postMessage(value: unknown): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  removeEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  close?(): void;
}

export interface SessionCoordinator {
  /** `true` solo si hay exclusión real entre pestañas y canal de aviso. */
  readonly crossTab: boolean;
  /** Ejecuta una tarea de sesión sin que otra pestaña la ejecute a la vez. */
  exclusive<T>(task: () => Promise<T>): Promise<T>;
  broadcast(reason: SessionEndReason): void;
  subscribe(listener: (reason: SessionEndReason) => void): () => void;
}

export interface CoordinatorOptions {
  name?: string;
  /** Identificador de esta pestaña; permite ignorar sus propios avisos. */
  id?: string;
  locks?: TabLocks | null;
  channel?: TabChannel | null;
}

const reasons: readonly SessionEndReason[] = ["logout", "expired", "deleted", "reset"];

function isReason(value: unknown): value is SessionEndReason {
  return typeof value === "string" && (reasons as readonly string[]).includes(value);
}
function isMessage(value: unknown): value is SessionMessage {
  if (value === null || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return typeof item.source === "string" && isReason(item.reason);
}

function detectLocks(): TabLocks | null {
  const locks = (globalThis as { navigator?: { locks?: TabLocks } }).navigator?.locks;
  return locks && typeof locks.request === "function" ? locks : null;
}
function detectChannel(name: string): TabChannel | null {
  const Constructor = (globalThis as { BroadcastChannel?: new (name: string) => TabChannel }).BroadcastChannel;
  return typeof Constructor === "function" ? new Constructor(name) : null;
}

export function createSessionCoordinator(options: CoordinatorOptions = {}): SessionCoordinator {
  const name = options.name ?? "neurotalk.session";
  const id = options.id ?? Math.random().toString(36).slice(2);
  const locks = options.locks !== undefined ? options.locks : detectLocks();
  const channel = options.channel !== undefined ? options.channel : detectChannel(name);

  // Sin Web Locks no se promete coordinación entre pestañas; solo se serializa aquí.
  let queue: Promise<unknown> = Promise.resolve();
  function exclusive<T>(task: () => Promise<T>): Promise<T> {
    if (locks) return locks.request<T>(`${name}.renew`, task);
    const run = queue.then(task, task);
    queue = run.then(() => undefined, () => undefined);
    return run;
  }

  const listeners = new Set<(reason: SessionEndReason) => void>();
  function onMessage(event: { data: unknown }) {
    const data = event.data;
    if (!isMessage(data) || data.source === id) return;
    listeners.forEach((listener) => listener(data.reason));
  }
  if (channel) channel.addEventListener("message", onMessage);

  return {
    crossTab: Boolean(locks && channel),
    exclusive,
    broadcast(reason) {
      if (!isReason(reason)) return;
      channel?.postMessage({ source: id, reason } satisfies SessionMessage);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
