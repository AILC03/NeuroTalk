export type Category = "WORK" | "ACADEMIC" | "DAILY";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type PracticeStatus = "ACTIVE" | "PAUSED" | "CLOSING" | "COMPLETED";
/** Proveedor declarado por la práctica; lo decide el servidor. */
export type Provider = "SIMULATED" | "GEMINI";
/** Motivo por el que una respuesta no vino del modelo real. */
export type FallbackReason = "QUOTA" | "RATE_LIMIT" | "TIMEOUT" | "EMPTY" | "ERROR" | "DEGRADED";
export type ReplyStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";
export type FeedbackStatus = "NOT_REQUESTED" | "NOT_AVAILABLE" | "PENDING" | "PROCESSING" | "READY" | "FAILED" | "INSUFFICIENT";
export type ConsentType = "PRIVACY_NOTICE" | "AI_PROCESSING" | "ADULT_DECLARATION";

export interface Page<T> { items: T[]; nextCursor: string | null }
export interface Scenario {
  id: string; versionId: string; version: number; title: string; category: Category;
  description: string; aiRole: string; objective: string; initiator: "USER" | "ASSISTANT";
  estimatedMinMinutes: number | null; estimatedMaxMinutes: number | null;
  contextFields: { key: string; label: string; defaultValue: string }[];
  startInstruction: string | null;
}
export interface Reply {
  id: string; status: ReplyStatus; errorCode: string | null;
  provider: Provider | null; fallbackReason: FallbackReason | null;
}
export interface Practice {
  id: string; scenarioId: string; scenarioTitle: string; category: Category; aiRole: string;
  difficulty: Difficulty; provider: Provider; providerModel: string | null; status: PracticeStatus;
  customContext: Record<string, string>; userMessageCount: number; messageCount: number;
  remainingUserMessages: number; limitWarning: boolean; practiceDurationSeconds: number;
  feedbackStatus: FeedbackStatus; fallbackMode: boolean; hasFeedback: boolean;
  latestReply: Reply | null;
  startedAt: string; pausedAt: string | null; finishedAt: string | null;
  pauseReason: string | null; finishReason: string | null;
}
/** Mensaje del historial: incluye el origen de una respuesta del personaje. */
export interface Message {
  id: string; role: "USER" | "ASSISTANT"; content: string; sequence: number;
  clientMessageId?: string | null; createdAt: string;
  provider: Provider | null; fallbackReason: FallbackReason | null;
}
/** Mensaje devuelto al confirmar un envío: sin `clientMessageId` ni origen. */
export interface SentMessage { id: string; role: "USER" | "ASSISTANT"; content: string; sequence: number; createdAt: string }
export interface FeedbackEntry { text: string; evidence: string }
export interface Feedback {
  summary: string; strengths: FeedbackEntry[]; practiceAreas: FeedbackEntry[]; suggestion: string;
  fallbackUsed: boolean; model: string; rubricVersion: string;
}
/** Respuesta de solicitud/consulta de retroalimentación; los campos dependen del estado. */
export interface FeedbackView {
  status: FeedbackStatus; summary?: string; strengths?: FeedbackEntry[]; practiceAreas?: FeedbackEntry[];
  suggestion?: string; fallbackUsed?: boolean; model?: string; errorCode?: string | null; notice?: string;
}
export interface PracticeResult { practice: Practice; feedback: Feedback | null; notice?: string }
export interface CreatePractice {
  clientRequestId: string; scenarioId: string; difficulty: Difficulty; customContext: Record<string, string>;
}
/** Filtros de historial; `scope` y `status` no se combinan. */
export interface PracticeFilters {
  scope?: "unfinished"; status?: PracticeStatus; difficulty?: Difficulty;
  scenarioId?: string; provider?: Provider; from?: string; to?: string;
}
export interface UserConsent { type: ConsentType; policyVersion: string; acceptedAt: string; revokedAt: string | null }
/** Aceptaciones enviadas al registro; el backend exige las tres en `true`. */
export interface Acceptances { privacyNotice: boolean; aiProcessing: boolean; adultDeclaration: boolean }
export interface StatisticsCount { practices: number; seconds: number }
export interface StatisticsDay extends StatisticsCount { date: string }
export interface StatisticsCategory extends StatisticsCount { category: Category }
export interface StatisticsDifficulty extends StatisticsCount { difficulty: Difficulty }
export interface FrequentScenario { scenarioId: string; title: string; practices: number }
export interface Statistics {
  period: { from: string; to: string; timeZone: string };
  provider: Provider;
  eligibleDefinition: string;
  totals: StatisticsCount;
  activity: StatisticsDay[];
  byCategory: StatisticsCategory[];
  byDifficulty: StatisticsDifficulty[];
  frequentScenario: FrequentScenario | null;
  frequentScenarioTie: boolean;
}
