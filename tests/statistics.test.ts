import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDay, frequentScenarioText, recentActivity, share } from "../src/features/progress/statisticsView";
import type { Statistics } from "../src/lib/types";

const statistics: Statistics = {
  period: { from: "2026-11-01T07:00:00.000Z", to: "2026-11-30T07:00:00.000Z", timeZone: "America/Tijuana" },
  provider: "GEMINI",
  eligibleDefinition: "Prácticas finalizadas con al menos un mensaje del usuario.",
  totals: { practices: 4, seconds: 900 },
  activity: [
    { date: "2026-11-28", practices: 1, seconds: 200 },
    { date: "2026-11-29", practices: 2, seconds: 500 },
    { date: "2026-11-30", practices: 1, seconds: 200 },
  ],
  byCategory: [{ category: "WORK", practices: 4, seconds: 900 }],
  byDifficulty: [{ difficulty: "MEDIUM", practices: 4, seconds: 900 }],
  frequentScenario: { scenarioId: "s", title: "Entrevista", practices: 2 },
  frequentScenarioTie: false,
};

test("los porcentajes solo se calculan sobre el total elegible", () => {
  assert.equal(share(1, 4), 25);
  assert.equal(share(4, 4), 100);
  assert.equal(share(1, 0), 0);
  assert.equal(share(0, 0), 0);
});

test("el escenario frecuente no elige ganador cuando hay empate", () => {
  assert.equal(frequentScenarioText(statistics), "Entrevista · 2 prácticas");
  const tied = { ...statistics, frequentScenarioTie: true };
  assert.match(frequentScenarioText(tied), /Hay escenarios empatados con 2 prácticas/);
  assert.equal(frequentScenarioText(tied).includes("Entrevista"), false);
  assert.match(frequentScenarioText({ ...statistics, frequentScenario: null }), /Aún no hay/);
});

test("la actividad no inventa días sin datos y conserva el orden", () => {
  const days = recentActivity(statistics.activity, 2);
  assert.deepEqual(days.map((day) => day.date), ["2026-11-29", "2026-11-30"]);
  assert.deepEqual(recentActivity([], 7), []);
  assert.equal(recentActivity(statistics.activity).length, 3);
  assert.equal(formatDay("2026-11-30"), "30/11/2026");
});
