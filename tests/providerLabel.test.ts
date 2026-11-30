import assert from "node:assert/strict";
import { test } from "node:test";
import { fallbackExplanation, fallbackModeNotice, messageOriginLabel, practiceOriginLabel } from "../src/features/practices/provider";

test("la práctica distingue proveedor declarado y modo de respaldo", () => {
  assert.equal(practiceOriginLabel("GEMINI", false), "Gemini");
  assert.equal(practiceOriginLabel("GEMINI", true), "Gemini con respaldo");
  assert.equal(practiceOriginLabel("SIMULATED", false), "Simulada");
  assert.equal(practiceOriginLabel("SIMULATED", true), "Simulada");
});

test("una respuesta del modelo real no lleva aviso y el respaldo sí", () => {
  assert.equal(messageOriginLabel("GEMINI", null), null);
  assert.equal(messageOriginLabel("GEMINI", "QUOTA"), null, "un motivo no aplica a una respuesta real");
  assert.equal(messageOriginLabel("SIMULATED", "QUOTA"), "Respuesta simulada de respaldo");
  assert.equal(messageOriginLabel("SIMULATED", "DEGRADED"), "Respuesta simulada de respaldo");
  assert.equal(messageOriginLabel("SIMULATED", null), "Respuesta simulada");
  assert.equal(messageOriginLabel(null, null), null);
});

test("la explicación del respaldo nombra el motivo sin afirmar IA real", () => {
  assert.match(fallbackExplanation("TIMEOUT"), /tardó demasiado/);
  assert.match(fallbackExplanation("DEGRADED"), /modo de respaldo/);
  assert.match(fallbackExplanation("QUOTA"), /^Respuesta de respaldo/);
  assert.equal(fallbackExplanation("ERROR").includes("Gemini"), false);
  assert.match(fallbackModeNotice, /no provendrán del modelo real/);
});
