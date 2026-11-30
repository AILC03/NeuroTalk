import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreNotice, sessionEndedNotice } from "../src/features/auth/notice";

test("el aviso distingue quién cerró la sesión sin filtrar datos", () => {
  assert.match(sessionEndedNotice("logout"), /otra pestaña/);
  assert.match(sessionEndedNotice("deleted"), /cuenta se eliminó/);
  assert.match(sessionEndedNotice("reset"), /contraseña cambió/);
  assert.match(sessionEndedNotice("expired"), /sesión venció/);
  assert.match(sessionEndedNotice(), /sesión venció/);
  for (const reason of ["logout", "deleted", "reset", "expired"] as const) {
    assert.equal(/token|cookie|@/.test(sessionEndedNotice(reason)), false);
  }
});
test("un fallo de restauración usa un mensaje seguro", () => {
  assert.equal(restoreNotice(new Error("Sin conexión.")), "Sin conexión.");
  assert.match(restoreNotice(undefined), /No se pudo recuperar la sesión/);
  assert.match(restoreNotice({ message: "interno" }), /No se pudo recuperar la sesión/);
});
