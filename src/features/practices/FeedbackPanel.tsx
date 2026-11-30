import { Text, View } from "react-native";
import type { Feedback, FeedbackEntry } from "../../lib/types";
import { Card, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";

function Entry({ entry }: { entry: FeedbackEntry }) {
  return <View style={{ gap: 6, borderLeftWidth: 3, borderColor: colors.mint, paddingLeft: 12 }}>
    <Text style={ui.body}>{entry.text}</Text>
    <Text selectable style={[ui.muted, { fontStyle: "italic" }]}>«{entry.evidence}»</Text>
  </View>;
}

/** Observaciones con su cita literal. Sin puntuaciones, niveles ni comparaciones. */
export function FeedbackPanel({ feedback }: { feedback: Feedback }) {
  return <>
    <Text style={ui.body}>{feedback.summary}</Text>
    {feedback.strengths.length ? <View style={{ gap: 10 }}><Text style={ui.label}>Fortalezas</Text>{feedback.strengths.map((entry, index) => <Entry key={`strength-${index}`} entry={entry} />)}</View> : null}
    {feedback.practiceAreas.length ? <View style={{ gap: 10 }}><Text style={ui.label}>Aspectos por practicar</Text>{feedback.practiceAreas.map((entry, index) => <Entry key={`area-${index}`} entry={entry} />)}</View> : null}
    {feedback.suggestion ? <Card style={{ backgroundColor: colors.mint, borderColor: colors.mint }}><Text style={ui.label}>Recomendación</Text><Text style={ui.body}>{feedback.suggestion}</Text></Card> : null}
    <Text style={[ui.muted, { fontSize: 12 }]}>Las citas provienen de tus mensajes en esta práctica. No es una evaluación clínica ni una calificación.</Text>
    {feedback.fallbackUsed ? <Text style={[ui.muted, { fontSize: 12 }]}>Parte de la conversación usó respuestas simuladas de respaldo.</Text> : null}
  </>;
}
