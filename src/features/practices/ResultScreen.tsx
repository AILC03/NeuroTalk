import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { Check } from "../../components/icons";
import { api } from "../../lib/api";
import { difficultyLabel, duration } from "../../lib/format";
import { useRemote } from "../../hooks/useRemote";
import { useOperationPolling } from "../../hooks/useOperationPolling";
import type { PollOutcome } from "../../hooks/polling";
import { BackHeader, Badge, Button, Card, Loading, Notice, Page, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";
import { practiceOriginLabel } from "./provider";
import { canRequestFeedback, canRetryFeedback, feedbackStatusLabel, isPendingFeedback } from "./feedback";

export function ResultScreen({ id, onHome, onRepeat, onConversation }: { id: string; onHome: () => void; onRepeat: (scenarioId: string) => void; onConversation: () => void }) {
  const remote = useRemote(() => api.result(id), [id]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const status = remote.data?.practice.feedbackStatus;
  const waiting = isPendingFeedback(status);

  /** Consulta el estado del feedback sin solicitar generación. */
  const consult = useCallback(async (): Promise<PollOutcome> => {
    const value = await remote.reload();
    return isPendingFeedback(value?.practice.feedbackStatus) ? "pending" : "done";
  }, [remote.reload]);
  const polling = useOperationPolling({ active: waiting, consult });

  async function run(task: () => Promise<unknown>) {
    setBusy(true); setError("");
    try { await task(); await remote.reload(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo completar la operación."); await remote.reload(); }
    finally { setBusy(false); }
  }

  const feedback = remote.data?.feedback ?? null;
  return <Page><BackHeader title="Resultado de la práctica" onBack={onHome} />
    {remote.loading && !remote.data ? <Loading /> : null}
    {remote.error ? <><Notice error>{remote.error}</Notice><Button title="Volver a cargar" secondary onPress={() => void remote.reload()} /></> : null}
    {remote.data ? <>
      <View style={{ alignItems: "center", gap: 18, paddingVertical: 8 }}><View style={{ width: 88, height: 88, backgroundColor: colors.mint, borderRadius: 44, alignItems: "center", justifyContent: "center" }}><Check color={colors.green} size={46} strokeWidth={1.7} /></View><Text accessibilityRole="header" style={[ui.title, { textAlign: "center", fontSize: 28 }]}>{remote.data.practice.status === "COMPLETED" ? "¡Terminaste tu práctica!" : "Tu práctica está guardada"}</Text></View>
      <View style={{ gap: 8 }}><Text style={ui.heading}>{remote.data.practice.scenarioTitle}</Text><Text style={ui.muted}>{difficultyLabel[remote.data.practice.difficulty]} · {duration(remote.data.practice.practiceDurationSeconds)} · {remote.data.practice.messageCount} mensajes</Text><Badge warning={remote.data.practice.provider !== "GEMINI"}>{practiceOriginLabel(remote.data.practice.provider, remote.data.practice.fallbackMode)}</Badge></View>
      <Card><Text style={ui.heading}>Tu sesión, en un vistazo</Text><Text style={ui.body}>Participaste con {remote.data.practice.userMessageCount} {remote.data.practice.userMessageCount === 1 ? "mensaje" : "mensajes"} en este escenario.</Text><Text style={ui.muted}>El tiempo corresponde a intervalos de práctica y excluye las pausas registradas.</Text></Card>

      <Card>
        <View style={ui.between}><Text style={ui.heading}>Retroalimentación</Text><Badge warning={!feedback}>{feedbackStatusLabel(status)}</Badge></View>
        {error ? <Notice error>{error}</Notice> : null}
        {feedback ? <>
          <Text style={ui.body}>{feedback.summary}</Text>
          {feedback.fallbackUsed ? <Text style={[ui.muted, { fontSize: 12 }]}>Esta práctica usó respuestas simuladas en parte de la conversación.</Text> : null}
        </> : null}
        {!feedback && canRequestFeedback(status) ? <>
          <Text style={ui.muted}>Se genera solo cuando la solicitas. Usa la conversación de esta práctica; no hay puntuaciones ni diagnósticos.</Text>
          <Button title="Solicitar retroalimentación" loading={busy} onPress={() => void run(() => api.requestFeedback(id))} />
        </> : null}
        {!feedback && status === "NOT_AVAILABLE" ? <Text style={ui.muted}>Esta práctica se realizó con el simulador, así que no hay retroalimentación del modelo real.</Text> : null}
        {!feedback && status === "INSUFFICIENT" ? <Text style={ui.muted}>No hay participación suficiente para evaluar. Necesitas al menos tres mensajes tuyos en la práctica.</Text> : null}
        {!feedback && waiting ? <>
          <Text style={ui.muted}>{remote.data.notice ?? "La retroalimentación se está generando."}</Text>
          {polling.exhausted ? <><Notice>Sigue en proceso. Puedes consultar su estado en unos momentos.</Notice><Button title="Consultar estado" secondary loading={polling.consulting} onPress={() => void polling.manual()} /></> : <Loading label="Consultando el estado…" />}
        </> : null}
        {!feedback && canRetryFeedback(status) ? <>
          <Notice error>{remote.data.notice ?? "La retroalimentación no pudo generarse."} Revisa el motivo antes de reintentar: cada intento puede consumir cuota del proveedor.</Notice>
          <Button title="Reintentar retroalimentación" loading={busy} onPress={() => void run(() => api.retryFeedback(id))} />
        </> : null}
      </Card>

      <Button title="Volver a practicar" arrow onPress={() => onRepeat(remote.data!.practice.scenarioId)} />
      <Button title="Ver conversación guardada" secondary onPress={onConversation} /><Button title="Ir al inicio" secondary onPress={onHome} />
    </> : null}
  </Page>;
}
