export type PeriodKey = "30d" | "year" | "all";

function isoDay(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/**
 * Fecha inicial del filtro en la zona del perfil, como `YYYY-MM-DD`.
 * El servidor interpreta el día en esa misma zona; `to` se omite para no fijar
 * un límite superior en el reloj del navegador.
 */
export function periodFrom(period: PeriodKey, timeZone: string, now = new Date()): string | undefined {
  if (period === "all") return undefined;
  if (period === "year") {
    const [year] = isoDay(now, timeZone).split("-");
    return `${year}-01-01`;
  }
  const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return isoDay(start, timeZone);
}
