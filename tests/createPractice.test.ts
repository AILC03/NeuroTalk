import assert from "node:assert/strict";
import { test } from "node:test";
import { createPracticeInput, creationErrorKind } from "../src/features/practices/create";

test("la creación conserva el UUID, recorta el contexto y no envía proveedor", () => {
  const input = createPracticeInput({
    clientRequestId: "12345678-1234-4234-8234-123456789abc", scenarioId: "escenario",
    difficulty: "MEDIUM", context: { puesto: "  Desarrolladora  ", vacio: "   " },
  });
  assert.deepEqual(input, {
    clientRequestId: "12345678-1234-4234-8234-123456789abc", scenarioId: "escenario",
    difficulty: "MEDIUM", customContext: { puesto: "Desarrolladora" },
  });
  assert.equal("provider" in input, false);
  assert.deepEqual(Object.keys(input).sort(), ["clientRequestId", "customContext", "difficulty", "scenarioId"]);
});

test("los errores de creación distinguen consentimiento, límite y conflicto", () => {
  assert.equal(creationErrorKind("AI_CONSENT_REQUIRED"), "consent");
  assert.equal(creationErrorKind("PRACTICE_LIMIT_REACHED"), "limit");
  assert.equal(creationErrorKind("IDEMPOTENCY_CONFLICT"), "conflict");
  assert.equal(creationErrorKind("NETWORK_ERROR"), null);
  assert.equal(creationErrorKind(undefined), null);
});
