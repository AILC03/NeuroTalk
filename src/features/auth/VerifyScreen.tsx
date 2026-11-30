import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../lib/api";
import { Brand, Button, Card, Loading, Notice, Page, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";
import { useAuth } from "./AuthProvider";

/**
 * Confirmación pública desde `?verify=`. Se envía una sola vez al montar;
 * un reintento manual es explícito porque el token es de un solo uso.
 */
export function VerifyScreen({ token, onDone }: { token: string; onDone: () => void }) {
  const auth = useAuth();
  const [state, setState] = useState<"checking" | "success" | "invalid" | "error">("checking");
  const [message, setMessage] = useState("");
  const sent = useRef(false);

  async function confirm() {
    setState("checking"); setMessage("");
    try {
      await api.confirmVerification(token);
      // Si hay sesión, el perfil es la fuente de verdad del nuevo estado.
      await auth.refresh().catch(() => null);
      setState("success");
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      if (code === "INVALID_TOKEN") setState("invalid");
      else { setState("error"); setMessage(failure instanceof Error ? failure.message : "No se pudo confirmar el enlace."); }
    }
  }

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void confirm();
    // El token se captura una sola vez; no depende de cambios de estado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <Page>
    <View style={{ width: "100%", maxWidth: 440, alignSelf: "center", flex: 1, gap: 24, paddingVertical: 14 }}>
      <Brand />
      <View style={{ flex: 1, minHeight: 32 }} />
      <Card style={{ padding: 26, borderRadius: 28, gap: 18 }}>
        <Text accessibilityRole="header" style={[ui.title, { color: colors.green, textAlign: "center", fontSize: 27 }]}>
          {state === "success" ? "Correo\nverificado." : state === "invalid" ? "Enlace no\nválido." : "Confirmando\ntu correo."}
        </Text>
        {state === "checking" ? <Loading label="Confirmando el enlace…" /> : null}
        {state === "success" ? <>
          <Notice>Tu correo quedó verificado en esta cuenta. Puedes seguir usando NeuroTalk con normalidad.</Notice>
          <Button title="Continuar" arrow onPress={onDone} />
        </> : null}
        {state === "invalid" ? <>
          <Notice error>El enlace no es válido, ya se usó o caducó. Si tu correo ya aparece verificado en el perfil, no necesitas hacer nada más.</Notice>
          <Button title="Ir al acceso" onPress={onDone} />
        </> : null}
        {state === "error" ? <>
          <Notice error>{message} Vuelve a abrir el enlace del correo o revisa tu perfil antes de reintentar.</Notice>
          <Button title="Reintentar confirmación" secondary onPress={() => void confirm()} />
          <Button title="Ir al acceso" onPress={onDone} />
        </> : null}
      </Card>
    </View>
  </Page>;
}
