import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { api, clearLocalSession, notifySessionEnded } from "../../lib/api";
import { Brand, Button, Card, Field, Notice, Page, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";
import { validateNewPassword } from "./validation";

/**
 * Restablecimiento público desde `?reset=`. El token solo vive en memoria y se
 * consume una sola vez; el botón se deshabilita mientras se envía.
 */
export function ResetPasswordScreen({ token, onDone }: { token: string; onDone: () => void }) {
  const [password, setPassword] = useState(""); const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [invalid, setInvalid] = useState(false);
  const [done, setDone] = useState(false);
  async function submit() {
    const problem = validateNewPassword(password, confirmation);
    setError(problem ?? "");
    if (problem) return;
    setBusy(true); setInvalid(false);
    try {
      await api.confirmPasswordReset(token, password);
      await clearLocalSession();
      notifySessionEnded("reset");
      setDone(true);
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      if (code === "INVALID_TOKEN") setInvalid(true);
      else setError(failure instanceof Error ? failure.message : "No se pudo cambiar la contraseña.");
    } finally { setBusy(false); }
  }
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}><Page>
    <View style={{ width: "100%", maxWidth: 440, alignSelf: "center", flex: 1, gap: 24, paddingVertical: 14 }}>
      <Brand />
      <View style={{ flex: 1, minHeight: 32 }} />
      <Card style={{ padding: 26, borderRadius: 28, gap: 18 }}>
        <Text accessibilityRole="header" style={[ui.title, { color: colors.green, textAlign: "center", fontSize: 27 }]}>{done ? "Contraseña\nactualizada." : invalid ? "Enlace no\nválido." : "Elige una nueva\ncontraseña."}</Text>
        {done ? <>
          <Notice>Tu contraseña se actualizó y las sesiones anteriores se cerraron. Inicia sesión con la nueva contraseña.</Notice>
          <Button title="Ir al acceso" arrow onPress={onDone} />
        </> : invalid ? <>
          <Notice error>El enlace no es válido, ya se usó o caducó. Solicita uno nuevo desde el acceso.</Notice>
          <Button title="Solicitar un enlace nuevo" onPress={onDone} />
        </> : <>
          <Text style={ui.muted}>Mínimo 12 caracteres y máximo 72 bytes. No se recorta la contraseña.</Text>
          <Field label="Nueva contraseña" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" editable={!busy} />
          <Field label="Repite la nueva contraseña" value={confirmation} onChangeText={setConfirmation} secureTextEntry autoCapitalize="none" autoComplete="new-password" editable={!busy} />
          {error ? <Notice error>{error}</Notice> : null}
          <Button title="Guardar nueva contraseña" loading={busy} disabled={!password || !confirmation} onPress={() => void submit()} />
          <Button title="Cancelar" secondary disabled={busy} onPress={onDone} />
        </>}
      </Card>
    </View>
  </Page></KeyboardAvoidingView>;
}
