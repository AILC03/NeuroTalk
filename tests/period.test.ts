import assert from "node:assert/strict";
import { test } from "node:test";
import { periodFrom } from "../src/features/progress/period";

test("el periodo inicial se calcula en la zona del perfil", () => {
  // 1 de enero 2026 a las 03:00 UTC sigue siendo 2025 en Tijuana (UTC-8).
  const january = new Date("2026-01-01T03:00:00.000Z");
  assert.equal(periodFrom("year", "America/Tijuana", january), "2025-01-01");
  assert.equal(periodFrom("year", "UTC", january), "2026-01-01");
});

test("los últimos 30 días restan 30 y respetan el cambio de mes", () => {
  const march = new Date("2026-03-31T18:00:00.000Z");
  assert.equal(periodFrom("30d", "UTC", march), "2026-03-01");
  assert.equal(periodFrom("30d", "America/Tijuana", march), "2026-03-01");
});

test("«Todo» no fija fecha inicial para no truncar el historial", () => {
  assert.equal(periodFrom("all", "America/Tijuana"), undefined);
});
