import assert from "node:assert/strict";
import { test } from "node:test";
import { createSessionCoordinator, type TabChannel, type TabLocks } from "../src/lib/sessionCoordinator";
import { createSession } from "../src/lib/session";

function fakeChannel() {
  const listeners = new Set<(event: { data: unknown }) => void>();
  const sent: unknown[] = [];
  const channel: TabChannel & { sent: unknown[] } = {
    sent,
    postMessage(value) { sent.push(value); listeners.forEach((listener) => listener({ data: value })); },
    addEventListener(_type, listener) { listeners.add(listener); },
    removeEventListener(_type, listener) { listeners.delete(listener); },
  };
  return channel;
}

function queueLocks() {
  let tail: Promise<unknown> = Promise.resolve();
  let active = 0;
  let peak = 0;
  const locks: TabLocks & { peak: () => number } = {
    peak: () => peak,
    request<T>(_name: string, callback: () => Promise<T>) {
      const run = tail.then(async () => { active += 1; peak = Math.max(peak, active); try { return await callback(); } finally { active -= 1; } });
      tail = run.then(() => undefined, () => undefined);
      return run;
    },
  };
  return locks;
}

test("la renovación se serializa entre pestañas con Web Locks", async () => {
  const locks = queueLocks();
  const order: string[] = [];
  const first = createSessionCoordinator({ locks, channel: null, id: "uno" });
  const second = createSessionCoordinator({ locks, channel: null, id: "dos" });
  await Promise.all([
    first.exclusive(async () => { order.push("a-inicio"); await new Promise((done) => setTimeout(done, 5)); order.push("a-fin"); }),
    second.exclusive(async () => { order.push("b-inicio"); await new Promise((done) => setTimeout(done, 1)); order.push("b-fin"); }),
  ]);
  assert.equal(locks.peak(), 1);
  assert.deepEqual(order, ["a-inicio", "a-fin", "b-inicio", "b-fin"]);
});

test("sin Web Locks no se promete coordinación entre pestañas", async () => {
  const channel = fakeChannel();
  const coordinator = createSessionCoordinator({ locks: null, channel });
  assert.equal(coordinator.crossTab, false);
  const order: number[] = [];
  await Promise.all([
    coordinator.exclusive(async () => { order.push(1); await new Promise((done) => setTimeout(done, 2)); order.push(2); }),
    coordinator.exclusive(async () => { order.push(3); order.push(4); }),
  ]);
  assert.deepEqual(order, [1, 2, 3, 4]);
});

test("los avisos de sesión no incluyen credenciales y omiten el origen propio", async () => {
  const channel = fakeChannel();
  const self = createSessionCoordinator({ locks: queueLocks(), channel, id: "origen" });
  const received: string[] = [];
  self.subscribe((reason) => received.push(reason));
  self.broadcast("logout");
  assert.deepEqual(channel.sent, [{ source: "origen", reason: "logout" }]);
  assert.deepEqual(received, []);

  const other = createSessionCoordinator({ locks: queueLocks(), channel, id: "otra" });
  const otherReceived: string[] = [];
  other.subscribe((reason) => otherReceived.push(reason));
  other.broadcast("expired");
  assert.deepEqual(received, ["expired"]);
  assert.deepEqual(otherReceived, []);
  assert.equal(JSON.stringify(channel.sent).includes("token"), false);
});

test("un mensaje inválido o un motivo desconocido no se propaga", () => {
  const channel = fakeChannel();
  const coordinator = createSessionCoordinator({ locks: queueLocks(), channel, id: "propio" });
  const received: string[] = [];
  coordinator.subscribe((reason) => received.push(reason));
  channel.postMessage({ source: "otra", reason: "reinicio" });
  channel.postMessage({ reason: "logout" });
  channel.postMessage(null);
  assert.deepEqual(received, []);
  assert.equal(coordinator.crossTab, true);
});

test("la sesión usa la exclusión inyectada para renovar", async () => {
  let renewing = 0;
  let peak = 0;
  const locks = queueLocks();
  const session = createSession({
    web: true,
    exclusive: (task) => locks.request("prueba", task),
    request: async <T,>() => {
      renewing += 1; peak = Math.max(peak, renewing);
      await new Promise((done) => setTimeout(done, 2));
      renewing -= 1;
      return { accessToken: "access", expiresIn: 900 } as T;
    },
  });
  await Promise.all([session.refresh(), session.refresh(), session.refresh()]);
  assert.equal(peak, 1);
  assert.equal(locks.peak(), 1);
  assert.equal(session.accessToken(), "access");
});
