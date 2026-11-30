import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canRequestFeedback, canRetryFeedback, feedbackStatusLabel, feedbackUnavailableBecauseSimulated, isPendingFeedback,
} from "../src/features/practices/feedback";

test("en Gemini, NOT_AVAILABLE significa que aún no se solicitó", () => {
  assert.equal(canRequestFeedback("NOT_AVAILABLE", "GEMINI"), true);
  assert.equal(canRequestFeedback("NOT_REQUESTED", "GEMINI"), true);
  assert.equal(feedbackStatusLabel("NOT_AVAILABLE", "GEMINI"), "Sin solicitar");
  assert.equal(feedbackUnavailableBecauseSimulated("NOT_AVAILABLE", "GEMINI"), false);
});

test("en simuladas, NOT_AVAILABLE es definitivo", () => {
  assert.equal(canRequestFeedback("NOT_AVAILABLE", "SIMULATED"), false);
  assert.equal(canRequestFeedback("NOT_REQUESTED", "SIMULATED"), false);
  assert.equal(feedbackStatusLabel("NOT_AVAILABLE", "SIMULATED"), "No disponible");
  assert.equal(feedbackUnavailableBecauseSimulated("NOT_AVAILABLE", "SIMULATED"), true);
});

test("no se vuelve a solicitar cuando ya hay resultado o intento en curso", () => {
  for (const status of ["PENDING", "PROCESSING", "READY", "FAILED", "INSUFFICIENT", undefined]) {
    assert.equal(canRequestFeedback(status, "GEMINI"), false, String(status));
  }
});

test("el reintento solo se ofrece tras un fallo", () => {
  assert.equal(canRetryFeedback("FAILED"), true);
  for (const status of ["NOT_REQUESTED", "PENDING", "PROCESSING", "READY", "INSUFFICIENT", "NOT_AVAILABLE"]) {
    assert.equal(canRetryFeedback(status), false, status);
  }
});

test("los estados pendientes se reconocen y se describen sin puntuaciones", () => {
  assert.equal(isPendingFeedback("PENDING"), true);
  assert.equal(isPendingFeedback("PROCESSING"), true);
  assert.equal(isPendingFeedback("READY"), false);
  assert.equal(isPendingFeedback(undefined), false);
  assert.equal(feedbackStatusLabel("INSUFFICIENT", "GEMINI"), "Sin participación suficiente");
  assert.equal(feedbackStatusLabel("READY", "GEMINI"), "Disponible");
  assert.equal(feedbackStatusLabel(undefined, "GEMINI"), "Sin solicitar");
  for (const status of ["READY", "FAILED", "PENDING", "INSUFFICIENT"]) {
    assert.equal(/\d|nota|puntaje|nivel/i.test(feedbackStatusLabel(status, "GEMINI")), false);
  }
});
