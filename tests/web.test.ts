import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, createHttpClient } from "../src/lib/http";
import { parseRoute, serializeRoute } from "../src/navigation/location";
import { validateCredentials, validateNewPassword, utf8Length } from "../src/features/auth/validation";

test("rutas web preservan pantalla e identificador sin datos personales", () => {
  const id = "12345678-1234-4234-8234-123456789abc";
  for (const name of ["home", "library", "progress", "profile"] as const) assert.deepEqual(parseRoute(serializeRoute({ name })), { name });
  for (const name of ["detail", "configure"] as const) assert.deepEqual(parseRoute(serializeRoute({ name, scenarioId: id })), { name, scenarioId: id });
  for (const name of ["chat", "result"] as const) assert.deepEqual(parseRoute(serializeRoute({ name, id })), { name, id });
});
test("rutas desconocidas y entradas inválidas vuelven a inicio", () => {
  for (const hash of ["", "#/desconocido", "#/practicas/no-es-uuid", "#/escenarios/%3Cscript%3E", "#https://untrusted.test"]) assert.deepEqual(parseRoute(hash), { name: "home" });
});
test("formulario identifica cada campo inválido y cuenta bytes sin registrar la contraseña", () => {
  const invalid = validateCredentials({ name: " ", email: "incorrecto", password: "corta" }, true);
  assert.deepEqual(Object.keys(invalid).sort(), ["acceptances", "email", "name", "password"]);
  assert.equal(utf8Length("á😀"), 6);
  assert.ok(validateCredentials({ name: "Prueba", email: "prueba@example.test", password: "á".repeat(37) }, true).password);
  const accepted = { privacyNotice: true, aiProcessing: true, adultDeclaration: true };
  assert.deepEqual(validateCredentials({ name: "Prueba", email: " prueba@example.test ", password: "Solo-Prueba-2026", acceptances: accepted }, true), {});
});
test("el registro exige las tres aceptaciones y nombra las que faltan", () => {
  const valid = { name: "Prueba", email: "prueba@example.test", password: "Solo-Prueba-2026", acceptances: { privacyNotice: true, aiProcessing: true, adultDeclaration: true } };
  assert.deepEqual(validateCredentials(valid, true), {});
  const partial = validateCredentials({ ...valid, acceptances: { privacyNotice: true, aiProcessing: false, adultDeclaration: false } }, true);
  assert.equal(partial.acceptances, "Para crear tu cuenta debes aceptar el procesamiento con IA y la declaración de mayoría de edad.");
  assert.match(validateCredentials({ ...valid, acceptances: undefined }, true).acceptances ?? "", /aviso de privacidad, el procesamiento con IA y la declaración/);
  assert.deepEqual(validateCredentials(valid, false), {});
});
test("HTTP web envía cookie/CSRF y Bearer solo si se proporciona", async () => {
  const client = createHttpClient({ baseUrl: "http://localhost:3018/api/v1", web: true, fetchImpl: async (_url, init) => {
    assert.equal(init?.credentials, "include");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("X-CSRF-Token"), "1"); assert.equal(headers.get("Authorization"), "Bearer token-ficticio");
    assert.equal(init?.body, JSON.stringify({ name: "Prueba" }));
    return Response.json({ ok: true });
  } });
  assert.deepEqual(await client("/resource", "POST", { name: "Prueba" }, "token-ficticio"), { ok: true });
});
test("HTTP distingue respuesta vacía válida, HTML inesperado y error público", async () => {
  const noContent = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => new Response(null, { status: 204 }) });
  assert.equal(await noContent("/delete"), undefined);
  const invalid = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => new Response("<html>internal-details</html>") });
  await assert.rejects(invalid("/resource"), (error: unknown) => error instanceof ApiError && error.code === "INVALID_RESPONSE" && !error.message.includes("internal-details"));
  const rejected = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => Response.json({ error: { message: "Práctica pausada.", code: "PRACTICE_PAUSED" } }, { status: 409, headers: { "X-Request-Id": "test-id" } }) });
  await assert.rejects(rejected("/resource"), { status: 409, code: "PRACTICE_PAUSED", requestId: "test-id" });
});
test("HTTP informa conexión/configuración inválida sin revelar URL ni credenciales", async () => {
  const offline = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => { throw new TypeError("private-details"); } });
  await assert.rejects(offline("/resource"), (error: unknown) => error instanceof ApiError && error.code === "NETWORK_ERROR" && !error.message.includes("private-details"));
  const invalid = createHttpClient({ baseUrl: "https://user:secret@example.test", web: true, fetchImpl: async () => { throw new Error("No debe llamarse"); } });
  await assert.rejects(invalid("/resource"), { code: "INVALID_API_URL" });
});
test("HTTP detecta timeout y conserva un error recuperable para idempotencia", async () => {
  const client = createHttpClient({ baseUrl: "http://localhost:3018", web: true, timeoutMs: 5, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  }) });
  await assert.rejects(client("/resource"), { code: "REQUEST_TIMEOUT", status: 0 });
});
test("la nueva contraseña respeta longitud, bytes y confirmación", () => {
  assert.equal(validateNewPassword("Solo-Prueba-2026", "Solo-Prueba-2026"), undefined);
  assert.match(validateNewPassword("", "") ?? "", /Escribe tu nueva contraseña/);
  assert.match(validateNewPassword("corta", "corta") ?? "", /al menos 12 caracteres/);
  assert.match(validateNewPassword("á".repeat(37), "á".repeat(37)) ?? "", /72 bytes/);
  assert.match(validateNewPassword("Solo-Prueba-2026", "Otra-Prueba-2026") ?? "", /no coinciden/);
});
test("HTTP acepta un 202 sin cuerpo y sigue rechazando contenido inválido", async () => {
  const accepted = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => new Response(null, { status: 202 }) });
  assert.equal(await accepted("/auth/verification/request", "POST"), undefined);
  const invalid = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => new Response("", { status: 200 }) });
  await assert.rejects(invalid("/recurso"), { code: "INVALID_RESPONSE" });
});
test("HTTP público no envía Authorization y toma el requestId del cuerpo", async () => {
  const client = createHttpClient({ baseUrl: "http://localhost:3018/api/v1", web: true, fetchImpl: async (url, init) => {
    assert.equal(String(url), "http://localhost:3018/api/v1/auth/verification/confirm");
    assert.equal(new Headers(init?.headers).get("Authorization"), null);
    assert.equal(new Headers(init?.headers).get("X-CSRF-Token"), "1");
    return Response.json({ error: { code: "INVALID_TOKEN", message: "El enlace no es válido.", requestId: "body-id" } }, { status: 400 });
  } });
  await assert.rejects(client("/auth/verification/confirm", "POST", { token: "ficticio" }), (error: unknown) =>
    error instanceof ApiError && error.status === 400 && error.code === "INVALID_TOKEN" && error.requestId === "body-id");
});
test("HTTP distingue cancelación del consumidor de timeout y red", async () => {
  const controller = new AbortController();
  controller.abort();
  const client = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async () => { throw new Error("No debe llamarse"); } });
  await assert.rejects(client("/resource", "GET", undefined, undefined, { signal: controller.signal }), { code: "REQUEST_CANCELLED", status: 0 });
  const inFlight = new AbortController();
  const running = createHttpClient({ baseUrl: "http://localhost:3018", web: true, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  }) });
  const promise = running("/resource", "GET", undefined, undefined, { signal: inFlight.signal });
  inFlight.abort();
  await assert.rejects(promise, { code: "REQUEST_CANCELLED", status: 0 });
});
