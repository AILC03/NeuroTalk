import assert from "node:assert/strict";
import { test } from "node:test";
import { hasActionParams, parseActionLink, takeActionLink } from "../src/navigation/actionLink";

test("un enlace único se interpreta por propósito", () => {
  assert.deepEqual(parseActionLink("?verify=abc123def456ghi7"), { kind: "verify", token: "abc123def456ghi7" });
  assert.deepEqual(parseActionLink("?reset=abc123def456ghi7"), { kind: "reset", token: "abc123def456ghi7" });
  assert.deepEqual(parseActionLink(""), null);
  assert.deepEqual(parseActionLink("?verify="), null);
  assert.deepEqual(parseActionLink("?otro=valor"), null);
});

test("ambos parámetros o repetidos se rechazan sin elegir uno", () => {
  assert.deepEqual(parseActionLink("?verify=aaa&reset=bbb"), { kind: "conflict", reason: "both" });
  assert.deepEqual(parseActionLink("?verify=aaa&verify=bbb"), { kind: "conflict", reason: "repeated" });
  assert.deepEqual(parseActionLink("?reset=aaa&reset=aaa"), { kind: "conflict", reason: "repeated" });
  assert.deepEqual(parseActionLink("?verify=%20&reset=bbb"), { kind: "reset", token: "bbb" });
});

test("la URL se limpia conservando ruta y hash, sin el token", () => {
  const calls: string[] = [];
  const link = takeActionLink({ search: "?verify=token-de-prueba", pathname: "/", hash: "#/inicio" }, (url) => calls.push(url));
  assert.deepEqual(link, { kind: "verify", token: "token-de-prueba" });
  assert.deepEqual(calls, ["/#/inicio"]);
  assert.equal(calls[0]!.includes("token"), false);
});

test("sin parámetros no se toca la URL y los parámetros vacíos sí se limpian", () => {
  assert.equal(hasActionParams(""), false);
  assert.equal(takeActionLink({ search: "", pathname: "/", hash: "" }, () => assert.fail("no debe limpiar")), null);
  const calls: string[] = [];
  assert.equal(takeActionLink({ search: "?verify=", pathname: "/", hash: "" }, (url) => calls.push(url)), null);
  assert.deepEqual(calls, ["/"]);
});
