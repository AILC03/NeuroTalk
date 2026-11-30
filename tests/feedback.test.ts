import assert from "node:assert/strict";
import { test } from "node:test";
import { canRequestFeedback, canRetryFeedback, feedbackStatusLabel, isPendingFeedback } from "../src/features/practices/feedback";

test("solo se solicita feedback cuando el servidor no registró un intento", () => {
  assert.equal(canRequestFeedback("NOT_REQUESTED"), true);
  for (const status of ["NOT_AVAILABLE", "PENDING", "PROCESSING", "READY", "FAILED", "INSUFFICIENT", undefined]) {
    assert.equal(canRequestFeedback(status), false, String(status));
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
  assert.equal(feedbackStatusLabel("INSUFFICIENT"), "Sin participación suficiente");
  assert.equal(feedbackStatusLabel("READY"), "Disponible");
  assert.equal(feedbackStatusLabel("NOT_AVAILABLE"), "No disponible");
  assert.equal(feedbackStatusLabel(undefined), "Sin solicitar");
  for (const status of ["READY", "FAILED", "PENDING", "INSUFFICIENT"]) {
    assert.equal(/\d|nota|puntaje|nivel/i.test(feedbackStatusLabel(status)), false);
  }
});
