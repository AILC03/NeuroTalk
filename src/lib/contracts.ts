import type {
  Category, Difficulty, FallbackReason, Feedback, FeedbackEntry, FeedbackStatus, FeedbackView, Message,
  Practice, PracticeResult, PracticeStatus, Provider, Reply, ReplyStatus, Statistics, UserConsent, ConsentType,
} from "./types";

/**
 * Validaciones mínimas en la frontera HTTP.
 * No sustituyen al servidor: rechazan representaciones que romperían la interfaz
 * sin rellenar campos ausentes con datos inventados.
 */

const providers: readonly Provider[] = ["SIMULATED", "GEMINI"];
const fallbackReasons: readonly FallbackReason[] = ["QUOTA", "RATE_LIMIT", "TIMEOUT", "EMPTY", "ERROR", "DEGRADED"];
const replyStatuses: readonly ReplyStatus[] = ["PENDING", "PROCESSING", "READY", "FAILED"];
const feedbackStatuses: readonly FeedbackStatus[] = ["NOT_REQUESTED", "NOT_AVAILABLE", "PENDING", "PROCESSING", "READY", "FAILED", "INSUFFICIENT"];
const practiceStatuses: readonly PracticeStatus[] = ["ACTIVE", "PAUSED", "CLOSING", "COMPLETED"];
const categories: readonly Category[] = ["WORK", "ACADEMIC", "DAILY"];
const difficulties: readonly Difficulty[] = ["EASY", "MEDIUM", "HARD"];
const consentTypes: readonly ConsentType[] = ["PRIVACY_NOTICE", "AI_PROCESSING", "ADULT_DECLARATION"];

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function text(value: unknown): value is string { return typeof value === "string"; }
function count(value: unknown): value is number { return typeof value === "number" && Number.isFinite(value) && value >= 0; }
function oneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}
function nullable<T extends string>(values: readonly T[], value: unknown): boolean {
  return value === null || oneOf(values, value);
}
function list(value: unknown, check: (item: unknown) => boolean): boolean {
  return Array.isArray(value) && value.every(check);
}
/** Instante ISO interpretable por `Date`; no exige formato exacto del servidor. */
function instant(value: unknown): boolean {
  return text(value) && !Number.isNaN(Date.parse(value));
}

export function isProvider(value: unknown): value is Provider { return oneOf(providers, value); }
export function isReply(value: unknown): value is Reply {
  const item = record(value);
  return Boolean(item) && text(item!.id) && oneOf(replyStatuses, item!.status)
    && (item!.errorCode === null || text(item!.errorCode))
    && nullable(providers, item!.provider) && nullable(fallbackReasons, item!.fallbackReason);
}

export function isPractice(value: unknown): value is Practice {
  const item = record(value);
  if (!item) return false;
  return text(item.id) && text(item.scenarioId) && text(item.scenarioTitle) && oneOf(categories, item.category)
    && oneOf(difficulties, item.difficulty) && oneOf(providers, item.provider)
    && (item.providerModel === null || text(item.providerModel)) && oneOf(practiceStatuses, item.status)
    && count(item.userMessageCount) && count(item.messageCount) && count(item.remainingUserMessages)
    && typeof item.limitWarning === "boolean" && count(item.practiceDurationSeconds)
    && oneOf(feedbackStatuses, item.feedbackStatus)
    && typeof item.fallbackMode === "boolean" && typeof item.hasFeedback === "boolean"
    && (item.latestReply === null || isReply(item.latestReply))
    && instant(item.startedAt) && (item.pausedAt === null || instant(item.pausedAt))
    && (item.finishedAt === null || instant(item.finishedAt));
}

export function isMessage(value: unknown): value is Message {
  const item = record(value);
  if (!item) return false;
  return text(item.id) && (item.role === "USER" || item.role === "ASSISTANT") && text(item.content)
    && count(item.sequence) && instant(item.createdAt)
    && nullable(providers, item.provider) && nullable(fallbackReasons, item.fallbackReason);
}

export function isFeedbackEntry(value: unknown): value is FeedbackEntry {
  const item = record(value);
  return Boolean(item) && text(item!.text) && text(item!.evidence);
}

export function isFeedback(value: unknown): value is Feedback {
  const item = record(value);
  if (!item) return false;
  return text(item.summary) && list(item.strengths, isFeedbackEntry) && list(item.practiceAreas, isFeedbackEntry)
    && text(item.suggestion) && typeof item.fallbackUsed === "boolean"
    && text(item.model) && text(item.rubricVersion);
}

export function isFeedbackView(value: unknown): value is FeedbackView {
  const item = record(value);
  if (!item || !oneOf(feedbackStatuses, item.status)) return false;
  return (item.summary === undefined || text(item.summary))
    && (item.strengths === undefined || list(item.strengths, isFeedbackEntry))
    && (item.practiceAreas === undefined || list(item.practiceAreas, isFeedbackEntry))
    && (item.suggestion === undefined || text(item.suggestion))
    && (item.fallbackUsed === undefined || typeof item.fallbackUsed === "boolean")
    && (item.model === undefined || text(item.model))
    && (item.errorCode === undefined || item.errorCode === null || text(item.errorCode))
    && (item.notice === undefined || text(item.notice));
}

export function isPracticeResult(value: unknown): value is PracticeResult {
  const item = record(value);
  if (!item) return false;
  return isPractice(item.practice) && (item.feedback === null || isFeedback(item.feedback))
    && (item.notice === undefined || text(item.notice));
}

export function isUserConsent(value: unknown): value is UserConsent {
  const item = record(value);
  return Boolean(item) && oneOf(consentTypes, item!.type) && text(item!.policyVersion)
    && instant(item!.acceptedAt) && (item!.revokedAt === null || instant(item!.revokedAt));
}

export interface UserProfileShape {
  id: string; displayName: string; email: string; timeZone: string;
  emailVerifiedAt: string | null; consents: UserConsent[];
}

export function isUserProfile(value: unknown): value is UserProfileShape {
  const item = record(value);
  if (!item) return false;
  return text(item.id) && text(item.displayName) && text(item.email) && text(item.timeZone)
    && (item.emailVerifiedAt === null || instant(item.emailVerifiedAt))
    && list(item.consents, isUserConsent);
}

function isStatisticsCount(value: unknown): boolean {
  const item = record(value);
  return Boolean(item) && count(item!.practices) && count(item!.seconds);
}

export function isStatistics(value: unknown): value is Statistics {
  const item = record(value);
  if (!item) return false;
  const period = record(item.period);
  if (!period || !instant(period.from) || !instant(period.to) || !text(period.timeZone)) return false;
  if (Date.parse(period.from as string) >= Date.parse(period.to as string)) return false;
  if (!oneOf(providers, item.provider) || !text(item.eligibleDefinition) || !isStatisticsCount(item.totals)) return false;
  if (!list(item.activity, (day) => { const entry = record(day); return Boolean(entry) && text(entry!.date) && isStatisticsCount(entry); })) return false;
  if (!list(item.byCategory, (entry) => { const row = record(entry); return Boolean(row) && oneOf(categories, row!.category) && isStatisticsCount(row); })) return false;
  if (!list(item.byDifficulty, (entry) => { const row = record(entry); return Boolean(row) && oneOf(difficulties, row!.difficulty) && isStatisticsCount(row); })) return false;
  if (item.frequentScenario !== null) {
    const scenario = record(item.frequentScenario);
    if (!scenario || !text(scenario.scenarioId) || !text(scenario.title) || !count(scenario.practices)) return false;
  }
  return typeof item.frequentScenarioTie === "boolean";
}
