import type { Statistics, StatisticsDay } from "../../lib/types";

/** Porcentaje sobre el total de prácticas elegibles; 0 cuando no hay datos. */
export function share(count: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((count / total) * 100);
}

/** Texto del escenario frecuente; no elige ganador si hay empate. */
export function frequentScenarioText(statistics: Statistics): string {
  const scenario = statistics.frequentScenario;
  if (!scenario) return "Aún no hay un escenario frecuente en este periodo.";
  if (statistics.frequentScenarioTie) return `Hay escenarios empatados con ${scenario.practices} ${scenario.practices === 1 ? "práctica" : "prácticas"}.`;
  return `${scenario.title} · ${scenario.practices} ${scenario.practices === 1 ? "práctica" : "prácticas"}`;
}

/** Últimos días con actividad que devolvió el servidor, sin rellenar ceros. */
export function recentActivity(days: StatisticsDay[], limit = 7): StatisticsDay[] {
  return [...days].sort((a, b) => a.date.localeCompare(b.date)).slice(-limit);
}

export function formatDay(date: string): string {
  const [year, month, day] = date.split("-");
  return [day, month, year].filter(Boolean).join("/");
}
