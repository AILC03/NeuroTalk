import { useCallback, useEffect, useRef, useState } from "react";
import { browserTimer, createPollLoop, REPLY_DELAYS, type PollOutcome } from "./polling";

/**
 * Consulta una operación pendiente con esperas crecientes y sin solapamientos.
 * Al agotarse, expone `exhausted` para que la vista ofrezca «Consultar estado»
 * sin declarar un fallo que el servidor no confirmó.
 */
export function useOperationPolling(options: {
  active: boolean; consult: () => Promise<PollOutcome>;
  onOutcome?: (outcome: PollOutcome) => void;
  delays?: readonly number[];
}) {
  const [exhausted, setExhausted] = useState(false);
  const [consulting, setConsulting] = useState(false);
  const consult = useRef(options.consult); consult.current = options.consult;
  const outcome = useRef(options.onOutcome); outcome.current = options.onOutcome;
  const { active, delays } = options;

  useEffect(() => {
    setExhausted(false);
    if (!active) return;
    const loop = createPollLoop({
      consult: () => consult.current(),
      timer: browserTimer,
      delays: delays ?? REPLY_DELAYS,
      onExhausted: () => setExhausted(true),
      onOutcome: (value) => outcome.current?.(value),
    });
    loop.start();
    return () => { loop.stop(); };
  }, [active, delays]);

  const manual = useCallback(async () => {
    setConsulting(true);
    try {
      const value = await consult.current();
      if (value !== "pending") setExhausted(false);
      return value;
    } finally { setConsulting(false); }
  }, []);

  return { exhausted, consulting, manual, reset: () => setExhausted(false) };
}
