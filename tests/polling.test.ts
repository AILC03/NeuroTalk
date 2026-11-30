import assert from "node:assert/strict";
import { test } from "node:test";
import { createPollLoop, REPLY_DELAYS, type PollOutcome, type PollTimer } from "../src/hooks/polling";

function fakeTimer() {
  const pending: { id: number; callback: () => void; ms: number }[] = [];
  let next = 0;
  const timer: PollTimer & { tick(): void; size(): number; delays(): number[] } = {
    set(callback, ms) { const id = next++; pending.push({ id, callback, ms }); return id; },
    clear(handle) { const index = pending.findIndex((item) => item.id === handle); if (index >= 0) pending.splice(index, 1); },
    tick() { const item = pending.shift(); item?.callback(); },
    size: () => pending.length,
    delays: () => pending.map((item) => item.ms),
  };
  return timer;
}
const flush = () => new Promise((done) => setImmediate(done));

test("las esperas son crecientes y se detienen en un resultado definitivo", async () => {
  const timer = fakeTimer();
  const outcomes: PollOutcome[] = ["pending", "pending", "done"];
  const seen: PollOutcome[] = [];
  let consulted = 0;
  const loop = createPollLoop({ timer, consult: async () => { consulted += 1; return outcomes.shift() ?? "done"; }, onOutcome: (value) => seen.push(value) });
  loop.start();
  await flush();
  assert.equal(consulted, 1); assert.deepEqual(timer.delays(), [REPLY_DELAYS[0]]);
  timer.tick(); await flush();
  assert.deepEqual(timer.delays(), [REPLY_DELAYS[1]], "no debe solaparse la siguiente espera");
  timer.tick(); await flush();
  assert.deepEqual(seen, ["pending", "pending", "done"]);
  assert.equal(loop.running(), false);
  assert.equal(timer.size(), 0);
  assert.deepEqual(timer.delays(), []);
});

test("al agotar las esperas avisa una vez y no declara fallo", async () => {
  const timer = fakeTimer();
  let exhausted = 0; let consulted = 0;
  const loop = createPollLoop({ timer, consult: async () => { consulted += 1; return "pending"; }, onExhausted: () => { exhausted += 1; } });
  loop.start();
  await flush();
  for (let index = 0; index < REPLY_DELAYS.length; index += 1) { timer.tick(); await flush(); }
  assert.equal(consulted, REPLY_DELAYS.length + 1);
  assert.equal(exhausted, 1);
  assert.equal(timer.size(), 0);
});

test("detener el ciclo descarta el temporizador y los resultados en curso", async () => {
  const timer = fakeTimer();
  let resolve: (value: PollOutcome) => void = () => {};
  const loop = createPollLoop({ timer, consult: () => new Promise((done) => { resolve = done; }) });
  loop.start();
  loop.stop();
  resolve("done");
  await flush();
  assert.equal(timer.size(), 0);
  assert.equal(loop.attempts(), 0);
});

test("la consulta manual no reinicia el ciclo ni cambia el estado", async () => {
  const timer = fakeTimer();
  let consulted = 0;
  const loop = createPollLoop({ timer, consult: async () => { consulted += 1; return "pending"; } });
  assert.equal(await loop.manual(), "pending");
  assert.equal(consulted, 1);
  assert.equal(timer.size(), 0);
  assert.equal(loop.attempts(), 0);
});
