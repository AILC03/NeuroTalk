import { Text, View } from "react-native";
import { Brand, Button, Card, Notice, Page, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";

/** Enlace con acciones incompatibles: no se consume ningún token. */
export function ActionConflictScreen({ reason, onDone }: { reason: "both" | "repeated"; onDone: () => void }) {
  return <Page>
    <View style={{ width: "100%", maxWidth: 440, alignSelf: "center", flex: 1, gap: 24, paddingVertical: 14 }}>
      <Brand />
      <View style={{ flex: 1, minHeight: 32 }} />
      <Card style={{ padding: 26, borderRadius: 28, gap: 18 }}>
        <Text accessibilityRole="header" style={[ui.title, { color: colors.green, textAlign: "center", fontSize: 27 }]}>Enlace no\nválido.</Text>
        <Notice error>{reason === "both"
          ? "Este enlace contiene dos acciones incompatibles. Abre únicamente el enlace de verificación o el de recuperación que recibiste."
          : "Este enlace repite una misma acción. Abre el enlace más reciente que recibiste."}</Notice>
        <Text style={ui.muted}>No se usó ningún enlace de tu cuenta. Puedes volver al acceso e iniciar sesión con normalidad.</Text>
        <Button title="Ir al acceso" arrow onPress={onDone} />
      </Card>
    </View>
  </Page>;
}
