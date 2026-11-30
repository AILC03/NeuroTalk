import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isFeedback, isFeedbackView, isMessage, isPractice, isPracticeResult, isStatistics, isUserProfile,
} from "../src/lib/contracts";

// Datos ficticios tomados de la forma documentada en specs/001-beta-web-integration/contract.md.
const practice = {
  id: "12345678-1234-4234-8234-123456789abc",
  scenarioId: "12345678-1234-4234-8234-123456789abd",
  scenarioTitle: "Entrevista de trabajo",
  category: "WORK",
  aiRole: "Reclutador",
  difficulty: "MEDIUM",
  provider: "GEMINI",
  providerModel: "gemini-3.5-flash-lite",
  status: "COMPLETED",
  customContext: {},
  userMessageCount: 3,
  messageCount: 7,
  remainingUserMessages: 27,
  limitWarning: false,
  practiceDurationSeconds: 240,
  feedbackStatus: "NOT_REQUESTED",
  fallbackMode: false,
  hasFeedback: false,
  latestReply: { id: "12345678-1234-4234-8234-123456789abe", status: "READY", errorCode: null, provider: "GEMINI", fallbackReason: null },
  startedAt: "2026-11-29T10:00:00.000Z",
  pausedAt: null,
  finishedAt: "2026-11-29T10:04:00.000Z",
  pauseReason: null,
  finishReason: "USER_REQUEST",
};

test("práctica válida incluye proveedor, respaldo y disponibilidad de feedback", () => {
  assert.equal(isPractice(practice), true);
  assert.equal(isPractice({ ...practice, provider: "OPENAI" }), false);
  assert.equal(isPractice({ ...practice, provider: "SIMULATED", providerModel: null, fallbackMode: true }), true);
  const { fallbackMode: _fallbackMode, ...sinRespaldo } = practice;
  assert.equal(isPractice(sinRespaldo), false);
});

test("mensaje de lista admite origen nulo y respaldo identificado", () => {
  const userMessage = { id: "a", role: "USER", content: "Hola", sequence: 1, clientMessageId: "12345678-1234-4234-8234-123456789abf", createdAt: "2026-11-29T10:00:00.000Z", provider: null, fallbackReason: null };
  const assistantMessage = { ...userMessage, id: "b", role: "ASSISTANT", provider: "SIMULATED", fallbackReason: "QUOTA" };
  assert.equal(isMessage(userMessage), true);
  assert.equal(isMessage(assistantMessage), true);
  assert.equal(isMessage({ ...assistantMessage, role: "SYSTEM" }), false);
  assert.equal(isMessage({ ...assistantMessage, fallbackReason: "DESCONOCIDO" }), false);
});

test("resultado y feedback aceptan estados incompletos según el contrato", () => {
  const feedback = { summary: "Resumen", strengths: [{ text: "Claridad", evidence: "Hola" }], practiceAreas: [], suggestion: "Sugerencia", fallbackUsed: false, model: "gemini-3.5-flash-lite", rubricVersion: "beta-1" };
  assert.equal(isFeedback(feedback), true);
  assert.equal(isFeedback({ ...feedback, strengths: [{ text: "Sin cita" }] }), false);
  assert.equal(isPracticeResult({ practice, feedback, notice: undefined }), true);
  assert.equal(isPracticeResult({ practice, feedback: null, notice: "Puedes solicitar retroalimentación." }), true);
  assert.equal(isPracticeResult({ practice }), false);
});

test("vista de feedback distingue estados y campos opcionales", () => {
  assert.equal(isFeedbackView({ status: "PENDING", notice: "La retroalimentación se está generando." }), true);
  assert.equal(isFeedbackView({ status: "FAILED", errorCode: "QUOTA" }), true);
  assert.equal(isFeedbackView({ status: "READY", summary: "Texto" }), true);
  assert.equal(isFeedbackView({ status: "OTRO_ESTADO" }), false);
  assert.equal(isFeedbackView({ summary: "Sin estado" }), false);
});

test("estadísticas exigen periodo, conteos y empate explícito", () => {
  const statistics = {
    period: { from: "2026-11-01T07:00:00.000Z", to: "2026-12-01T07:00:00.000Z", timeZone: "America/Tijuana" },
    provider: "GEMINI",
    eligibleDefinition: "Prácticas finalizadas con al menos un mensaje del usuario.",
    totals: { practices: 2, seconds: 480 },
    activity: [{ date: "2026-11-29", practices: 2, seconds: 480 }],
    byCategory: [{ category: "WORK", practices: 2, seconds: 480 }],
    byDifficulty: [{ difficulty: "MEDIUM", practices: 2, seconds: 480 }],
    frequentScenario: { scenarioId: "12345678-1234-4234-8234-123456789abd", title: "Entrevista de trabajo", practices: 2 },
    frequentScenarioTie: false,
  };
  assert.equal(isStatistics(statistics), true);
  assert.equal(isStatistics({ ...statistics, frequentScenario: null, totals: { practices: 0, seconds: 0 }, activity: [], byCategory: [], byDifficulty: [], frequentScenarioTie: false }), true);
  assert.equal(isStatistics({ ...statistics, provider: "SIMULATED,GEMINI" }), false);
  assert.equal(isStatistics({ ...statistics, period: { from: "2026-12-01", to: "2026-11-01", timeZone: "America/Tijuana" } }), false);
});

test("perfil requiere consentimientos con vigencia legible", () => {
  const profile = {
    id: "12345678-1234-4234-8234-123456789abc", displayName: "Prueba", email: "prueba@example.test",
    timeZone: "America/Tijuana", emailVerifiedAt: null,
    consents: [{ type: "AI_PROCESSING", policyVersion: "beta-1", acceptedAt: "2026-11-29T10:00:00.000Z", revokedAt: null }],
  };
  assert.equal(isUserProfile(profile), true);
  assert.equal(isUserProfile({ ...profile, consents: [{ type: "OTHER" }] }), false);
  assert.equal(isUserProfile({ ...profile, emailVerifiedAt: "2026-11-29T10:00:00.000Z" }), true);
});
