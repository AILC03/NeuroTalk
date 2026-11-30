import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { ApiError } from "../src/lib/http";
import { createSession } from "../src/lib/session";

type Request = <T>(path: string, method?: string, body?: unknown, accessToken?: string) => Promise<T>;
const asRequest = (impl: (path: string, method?: string, body?: unknown, token?: string) => Promise<unknown>) => impl as Request;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}
const unauthenticated = () => new ApiError("Inicia sesión nuevamente.", 401, "UNAUTHENTICATED");

test("una sola renovación atiende solicitudes concurrentes", async () => {
  let refreshes = 0; let protectedCalls = 0;
  const session = createSession({ web: true, request: asRequest(async (path, _method, _body, token) => {
    if (path === "/auth/refresh") { refreshes += 1; return { accessToken: "access-1", expiresIn: 900 }; }
    protectedCalls += 1;
    if (token !== "access-1") throw unauthenticated();
    return { path, token };
  }) });
  const result = await Promise.all([session.authorized<{ token: string }>("/a"), session.authorized<{ token: string }>("/b")]);
  assert.equal(refreshes, 1);
  assert.equal(protectedCalls, 4);
  assert.deepEqual(result.map((item) => item.token), ["access-1", "access-1"]);
});

test("tras renovar reintenta una sola vez y cierra la sesión con 401 confirmado", async () => {
  let refreshes = 0; let protectedCalls = 0; let expired = 0; let cleared = 0;
  const session = createSession({ web: true, onExpired: () => { expired += 1; }, onClear: () => { cleared += 1; },
    request: asRequest(async (path) => {
      if (path === "/auth/refresh") { refreshes += 1; return { accessToken: "access", expiresIn: 900 }; }
      protectedCalls += 1;
      throw unauthenticated();
    }) });
  await assert.rejects(session.authorized("/protegido"), { code: "UNAUTHENTICATED", status: 401 });
  assert.equal(refreshes, 1);
  assert.equal(protectedCalls, 2);
  assert.equal(expired, 1);
  assert.equal(cleared, 1);
  assert.equal(session.accessToken(), undefined);
});

test("un fallo de red no se confunde con sesión expirada", async () => {
  let refreshes = 0; let expired = 0;
  const session = createSession({ web: true, onExpired: () => { expired += 1; },
    request: asRequest(async (path) => {
      if (path === "/auth/refresh") refreshes += 1;
      throw new ApiError("Sin conexión.", 0, "NETWORK_ERROR");
    }) });
  await assert.rejects(session.authorized("/protegido"), { code: "NETWORK_ERROR" });
  assert.equal(refreshes, 0);
  assert.equal(expired, 0);
});

test("tokens de una sesión limpiada durante la renovación se descartan", async (context: TestContext) => {
  const gate = deferred<{ accessToken: string; expiresIn: number }>();
  let protectedCalls = 0; let expired = 0;
  const session = createSession({ web: true, onExpired: () => { expired += 1; },
    request: asRequest(async (path, _method, _body, token) => {
      if (path === "/auth/refresh") return gate.promise;
      protectedCalls += 1;
      if (!token) throw unauthenticated();
      return { ok: true };
    }) });
  const pending = session.authorized("/protegido");
  await new Promise((done) => setTimeout(done, 0));
  await session.clear();
  gate.resolve({ accessToken: "obsoleto", expiresIn: 900 });
  await assert.rejects(pending, { code: "SESSION_CHANGED" });
  assert.equal(session.accessToken(), undefined);
  assert.equal(expired, 0);
  assert.equal(protectedCalls, 1);
  context.diagnostic("no se reintentó con el token de la sesión anterior");
});

test("la sesión móvil guarda y borra el refresh en el almacenamiento inyectado", async () => {
  const stored = new Map<string, string>();
  const session = createSession({ web: false,
    store: {
      read: async () => stored.get("refresh"),
      write: async (value) => { stored.set("refresh", value); },
      clear: async () => { stored.delete("refresh"); },
    },
    request: asRequest(async (path) => {
      if (path === "/auth/refresh") {
        assert.equal(stored.get("refresh"), "refresh-1");
        return { accessToken: "access-2", expiresIn: 900, refreshToken: "refresh-2" };
      }
      return { ok: true };
    }) });
  await session.save({ accessToken: "access-1", expiresIn: 900, refreshToken: "refresh-1" });
  assert.equal(stored.get("refresh"), "refresh-1");
  await session.refresh();
  assert.equal(stored.get("refresh"), "refresh-2");
  await session.clear();
  assert.equal(stored.has("refresh"), false);
  assert.equal(session.accessToken(), undefined);
});
