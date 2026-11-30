import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "../../lib/api";
import type { Practice, Provider } from "../../lib/types";
import { categoryLabel, difficultyLabel, duration } from "../../lib/format";
import { useRemote } from "../../hooks/useRemote";
import { Badge, Button, Card, ConfirmDialog, Empty, Loading, Notice, Page, ui } from "../../components/ui";
import { colors, categoryColors } from "../../theme/tokens";
import { useAuth } from "../auth/AuthProvider";
import { PracticeCard } from "../practices/PracticeCard";
import { periodFrom, type PeriodKey } from "./period";
import { formatDay, frequentScenarioText, recentActivity, share } from "./statisticsView";

const periods: { key: PeriodKey; label: string }[] = [
  { key: "30d", label: "Últimos 30 días" },
  { key: "year", label: "Este año" },
  { key: "all", label: "Todo" },
];
const origins: { key: Provider | "ALL"; label: string }[] = [
  { key: "ALL", label: "Todas" },
  { key: "GEMINI", label: "Gemini" },
  { key: "SIMULATED", label: "Simuladas" },
];

export function ProgressScreen({ onResult }: { onResult: (id: string) => void }) {
  const { user } = useAuth();
  const timeZone = user?.timeZone ?? "America/Tijuana";
  const [tab, setTab] = useState<"progress" | "history">("progress"); const [selected, setSelected] = useState<Practice | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");

  const [provider, setProvider] = useState<Provider | "ALL">("ALL");
  const [statsProvider, setStatsProvider] = useState<Provider>("GEMINI");
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [items, setItems] = useState<Practice[]>([]); const [cursor, setCursor] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false); const [historyError, setHistoryError] = useState("");
  const [retry, setRetry] = useState(0);
  const request = useRef(0);
  const filterKey = `${provider}|${period}|${timeZone}|${retry}`;

  const stats = useRemote(() => api.statistics({ provider: statsProvider, ...(periodFrom(period, timeZone) ? { from: periodFrom(period, timeZone)! } : {}) }), [statsProvider, period, timeZone]);
  useEffect(() => {
    if (tab !== "history") return;
    const current = ++request.current;
    setItems([]); setCursor(null); setLoadingHistory(true); setHistoryError("");
    api.practices({ status: "COMPLETED", ...(provider === "ALL" ? {} : { provider }), ...(periodFrom(period, timeZone) ? { from: periodFrom(period, timeZone)! } : {}), limit: 20 })
      .then((page) => { if (current !== request.current) return; setItems(page.items); setCursor(page.nextCursor); })
      .catch((failure: unknown) => { if (current === request.current) setHistoryError(failure instanceof Error ? failure.message : "No se pudo cargar el historial."); })
      .finally(() => { if (current === request.current) setLoadingHistory(false); });
  }, [filterKey, tab]);

  async function more() {
    if (!cursor || loadingHistory) return;
    const current = request.current;
    setLoadingHistory(true); setHistoryError("");
    try {
      const page = await api.practices({ status: "COMPLETED", ...(provider === "ALL" ? {} : { provider }), ...(periodFrom(period, timeZone) ? { from: periodFrom(period, timeZone)! } : {}), cursor, limit: 20 });
      if (current !== request.current) return;
      setItems((current) => { const seen = new Set(current.map((item) => item.id)); return [...current, ...page.items.filter((item) => !seen.has(item.id))]; });
      setCursor(page.nextCursor);
    } catch (failure) { if (current === request.current) setHistoryError(failure instanceof Error ? failure.message : "No se pudo cargar más historial."); }
    finally { if (current === request.current) setLoadingHistory(false); }
  }

  async function remove() {
    if (!selected) return;
    setBusy(true); setError("");
    try { await api.deletePractice(selected.id); setSelected(null); setItems((current) => current.filter((item) => item.id !== selected.id)); setRetry((current) => current + 1); await stats.reload(); }
    catch (failure) { setSelected(null); setError(failure instanceof Error ? failure.message : "No se pudo eliminar la práctica."); }
    finally { setBusy(false); }
  }
  const groups = items.reduce<Record<string, Practice[]>>((result, item) => {
    const month = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric", timeZone }).format(new Date(item.finishedAt ?? item.startedAt));
    (result[month] ??= []).push(item); return result;
  }, {});
  return <Page><View style={{ gap: 8 }}><Text accessibilityRole="header" style={ui.title}>{tab === "progress" ? "Mi actividad" : "Historial"}</Text><Text style={ui.muted}>{tab === "progress" ? "Resumen descriptivo de tus prácticas." : "Revisa las situaciones que has practicado."}</Text></View>
    <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: "#e9ede5", padding: 5, borderRadius: 17 }}>{(["progress", "history"] as const).map((value) => <Pressable key={value} accessibilityRole="tab" accessibilityLabel={value === "progress" ? "Ver actividad" : "Ver historial"} accessibilityState={{ selected: tab === value }} aria-selected={tab === value} onPress={() => setTab(value)} style={{ flex: 1, padding: 13, borderRadius: 13, alignItems: "center", backgroundColor: tab === value ? "white" : "transparent" }}><Text style={{ color: colors.greenDark, fontWeight: "700" }}>{value === "progress" ? "Actividad" : "Historial"}</Text></Pressable>)}</View>
    {error || stats.error ? <><Notice error>{error || stats.error}</Notice><Button title="Reintentar carga" secondary onPress={() => void stats.reload()} /></> : null}
    {tab === "progress" && stats.loading && !stats.data ? <Loading label="Consultando tu actividad…" /> : null}
    {tab === "progress" && stats.data ? <>
      <View style={{ gap: 8 }}><Text style={ui.label}>Proveedor de estas cifras</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{origins.filter((option) => option.key !== "ALL").map((option) => <Pressable key={option.key} accessibilityRole="radio" accessibilityLabel={`Cifras de ${option.label}`} accessibilityState={{ checked: statsProvider === option.key }} aria-checked={statsProvider === option.key} onPress={() => setStatsProvider(option.key as Provider)} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: statsProvider === option.key ? colors.green : colors.border, backgroundColor: statsProvider === option.key ? colors.mint : "white" }}><Text style={{ color: statsProvider === option.key ? colors.greenDark : colors.muted, fontWeight: "600" }}>{option.label}</Text></Pressable>)}</View></View>
      <View style={{ gap: 8 }}><Text style={ui.label}>Periodo</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{periods.map((option) => <Pressable key={option.key} accessibilityRole="radio" accessibilityLabel={`Periodo ${option.label}`} accessibilityState={{ checked: period === option.key }} aria-checked={period === option.key} onPress={() => setPeriod(option.key)} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: period === option.key ? colors.green : colors.border, backgroundColor: period === option.key ? colors.mint : "white" }}><Text style={{ color: period === option.key ? colors.greenDark : colors.muted, fontWeight: "600" }}>{option.label}</Text></Pressable>)}</View></View>
      <Badge>Actividad descriptiva · {stats.data.provider === "GEMINI" ? "Gemini" : "Simuladas"}</Badge>
      <Text style={[ui.muted, { fontSize: 12 }]}>Periodo: {formatDay(stats.data.period.from.slice(0, 10))} a {formatDay(stats.data.period.to.slice(0, 10))} · Zona {stats.data.period.timeZone}</Text>
      <View style={{ flexDirection: "row", gap: 14 }}><Card style={{ flex: 1 }}><Text style={[ui.title, { color: colors.green }]}>{stats.data.totals.practices}</Text><Text style={ui.muted}>Prácticas registradas</Text></Card><Card style={{ flex: 1 }}><Text style={[ui.title, { color: colors.green, fontSize: 27 }]}>{stats.data.totals.seconds ? duration(stats.data.totals.seconds) : "0 min"}</Text><Text style={ui.muted}>Tiempo de práctica</Text></Card></View>
      <Card><Text style={ui.heading}>Días con actividad</Text>{recentActivity(stats.data.activity).length ? recentActivity(stats.data.activity).map((day) => <View key={day.date} style={ui.between}><Text style={ui.muted}>{formatDay(day.date)}</Text><Text style={ui.body}>{day.practices} {day.practices === 1 ? "práctica" : "prácticas"} · {duration(day.seconds)}</Text></View>) : <Text style={ui.muted}>No hay días con actividad en este periodo.</Text>}<Text style={[ui.muted, { fontSize: 12 }]}>Se muestran los últimos días registrados; no se rellenan días sin actividad.</Text></Card>
      <Card><Text style={ui.heading}>Categorías practicadas</Text>{stats.data.byCategory.length ? stats.data.byCategory.map((item) => { const value = share(item.practices, stats.data!.totals.practices); return <View key={item.category} style={{ gap: 6 }}><View style={ui.between}><Text style={ui.muted}>{categoryLabel[item.category]}</Text><Text style={{ color: categoryColors[item.category].foreground, fontWeight: "700" }}>{item.practices} · {value}%</Text></View><View style={{ height: 7, backgroundColor: "#edf0ea", borderRadius: 5 }}><View style={{ height: 7, width: `${value}%`, borderRadius: 5, backgroundColor: item.category === "WORK" ? colors.green : item.category === "ACADEMIC" ? "#998bb7" : "#dda66b" }} /></View></View>; }) : <Text style={ui.muted}>Sin prácticas en este periodo.</Text>}</Card>
      <Card><Text style={ui.heading}>Dificultad</Text>{stats.data.byDifficulty.length ? stats.data.byDifficulty.map((item) => <View key={item.difficulty} style={ui.between}><Text style={ui.muted}>{difficultyLabel[item.difficulty]}</Text><Text style={ui.body}>{item.practices} · {share(item.practices, stats.data!.totals.practices)}%</Text></View>) : <Text style={ui.muted}>Sin prácticas en este periodo.</Text>}</Card>
      <Card style={{ backgroundColor: colors.mint }}><Text style={[ui.label, { color: colors.green }]}>Escenario frecuente</Text><Text style={ui.body}>{frequentScenarioText(stats.data)}</Text>{stats.data.frequentScenarioTie ? <Text style={[ui.muted, { fontSize: 12 }]}>No se elige un escenario como ganador.</Text> : null}</Card>
      <Text style={[ui.muted, { fontSize: 12 }]}>{stats.data.eligibleDefinition} Estas cifras son descriptivas: no son una calificación de comunicación ni una prueba de mejora.</Text>
    </> : null}
    {tab === "history" ? <>
      <View style={{ gap: 8 }}><Text style={ui.label}>Proveedor</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{origins.map((option) => <Pressable key={option.key} accessibilityRole="radio" accessibilityLabel={`Proveedor ${option.label}`} accessibilityState={{ checked: provider === option.key }} aria-checked={provider === option.key} onPress={() => setProvider(option.key)} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: provider === option.key ? colors.green : colors.border, backgroundColor: provider === option.key ? colors.mint : "white" }}><Text style={{ color: provider === option.key ? colors.greenDark : colors.muted, fontWeight: "600" }}>{option.label}</Text></Pressable>)}</View></View>
      <View style={{ gap: 8 }}><Text style={ui.label}>Periodo</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{periods.map((option) => <Pressable key={option.key} accessibilityRole="radio" accessibilityLabel={`Periodo ${option.label}`} accessibilityState={{ checked: period === option.key }} aria-checked={period === option.key} onPress={() => setPeriod(option.key)} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: period === option.key ? colors.green : colors.border, backgroundColor: period === option.key ? colors.mint : "white" }}><Text style={{ color: period === option.key ? colors.greenDark : colors.muted, fontWeight: "600" }}>{option.label}</Text></Pressable>)}</View></View>
      {historyError ? <><Notice error>{historyError}</Notice><Button title="Reintentar carga" secondary onPress={() => setRetry((current) => current + 1)} /></> : null}
      {loadingHistory && !items.length ? <Loading label="Consultando historial…" /> : null}
      {!loadingHistory && !items.length && !historyError ? <Empty title="Aún no tienes prácticas en este filtro" description="Prueba con otro proveedor o un periodo más amplio. Las prácticas que termines aparecerán aquí." /> : null}
      {Object.entries(groups).map(([month, list]) => <View key={month} style={{ gap: 14 }}><Text style={ui.eyebrow}>{month}</Text>{list.map((item) => <PracticeCard key={item.id} practice={item} disabled={busy} onOpen={() => onResult(item.id)} onDelete={() => setSelected(item)} />)}</View>)}
      {cursor ? <Button title={loadingHistory ? "Cargando…" : "Cargar más"} secondary loading={loadingHistory} onPress={() => void more()} /> : null}
      <Text style={[ui.muted, { fontSize: 12 }]}>Las fechas usan tu zona horaria ({timeZone}); el intervalo incluye el día inicial y excluye el final.</Text>
    </> : null}
    <ConfirmDialog visible={Boolean(selected)} title="¿Eliminar esta práctica?" description="Se eliminarán sus mensajes y resultados. También dejará de aparecer en tus indicadores." loading={busy} onConfirm={() => void remove()} onCancel={() => setSelected(null)} />
  </Page>;
}
