/** Esperas crecientes aprobadas para recuperar una operación pendiente. */
export const REPLY_DELAYS = [1000, 2000, 3000, 4000, 5000] as const;

export type PollOutcome = "pending" | "done" | "failed";

export interface PollTimer {
  set(callback: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export const browserTimer: PollTimer = {
  set: (callback, ms) => setTimeout(callback, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface PollLoopOptions {
  consult: () => Promise<PollOutcome>;
  timer: PollTimer;
  delays?: readonly number[];
  onOutcome?: (outcome: PollOutcome) => void;
  /** Se ejecuta una sola vez al agotar las esperas sin resultado definitivo. */
  onExhausted?: () => void;
}

export interface PollLoop {
  start(): void;
  stop(): void;
  /** Consulta manual; no reinicia el ciclo ni declara un fallo. */
  manual(): Promise<PollOutcome>;
  running(): boolean;
  attempts(): number;
}

/**
 * Ciclo de consultas con espera creciente y sin solapamientos.
 * Termina al obtener un resultado definitivo, al agotar las esperas o al detenerse.
 * Nunca modifica el estado del servidor: solo lee.
 */
export function createPollLoop(options: PollLoopOptions): PollLoop {
  const delays = options.delays ?? REPLY_DELAYS;
  let attempt = 0;
  let handle: unknown;
  let stopped = true;
  let running = false;
  let generation = 0;

  function schedule(current: number) {
    if (attempt >= delays.length) {
      stopped = true;
      options.onExhausted?.();
      return;
    }
    const delay = delays[attempt]!;
    attempt += 1;
    handle = options.timer.set(() => { void tick(current); }, delay);
  }

  async function tick(current: number) {
    if (stopped || current !== generation) return;
    running = true;
    let outcome: PollOutcome = "pending";
    try { outcome = await options.consult(); }
    catch { outcome = "pending"; }
    finally { running = false; }
    if (stopped || current !== generation) return;
    options.onOutcome?.(outcome);
    if (outcome !== "pending") { stop(); return; }
    schedule(current);
  }

  function stop() {
    stopped = true;
    generation += 1;
    if (handle !== undefined) { options.timer.clear(handle); handle = undefined; }
  }

  return {
    start() {
      if (!stopped) return;
      stopped = false;
      attempt = 0;
      generation += 1;
      void tick(generation);
    },
    stop,
    async manual() {
      if (running) return "pending";
      running = true;
      try { return await options.consult(); }
      catch { return "pending"; }
      finally { running = false; }
    },
    running: () => running,
    attempts: () => attempt,
  };
}
