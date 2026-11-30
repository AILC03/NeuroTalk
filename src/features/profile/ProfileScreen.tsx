import { useState } from "react";
import { Text, View } from "react-native";
import { api } from "../../lib/api";
import { initials } from "../../lib/format";
import { Badge, Button, Card, Field, Notice, Page, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";
import { useAuth } from "../auth/AuthProvider";

export function ProfileScreen() {
  const auth = useAuth(); const [name, setName] = useState(auth.user?.displayName ?? "");
  const [password, setPassword] = useState(""); const [deleting, setDeleting] = useState(false); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const [message, setMessage] = useState("");
  const [revoking, setRevoking] = useState(false);

  const verified = Boolean(auth.user?.emailVerifiedAt);
  const aiConsent = auth.user?.consents?.find((consent) => consent.type === "AI_PROCESSING" && consent.revokedAt === null);
  async function run(task: () => Promise<void>, success = "") {
    setBusy(true); setError(""); setMessage("");
    try { await task(); setMessage(success); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo completar la operación."); }
    finally { setBusy(false); setPassword(""); }
  }
  async function revoke() {
    setRevoking(false);
    await run(async () => {
      await api.revokeConsent("AI_PROCESSING");
      await auth.refresh();
    }, "La IA real quedó desactivada para prácticas nuevas. Tus prácticas anteriores no cambian.");
  }
  async function requestVerification() {
    setBusy(true); setError(""); setMessage("");
    try {
      await api.requestVerification();
      // El backend responde 204 si ya estaba verificado: se confirma con el perfil.
      const updated = await auth.refresh();
      setMessage(updated?.emailVerifiedAt
        ? "Tu correo ya estaba verificado."
        : "Solicitud registrada. Si el correo está configurado, recibirás un enlace de verificación; revisa también la carpeta de correo no deseado.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo solicitar la verificación."); }
    finally { setBusy(false); }
  }
  return <Page><Text accessibilityRole="header" style={ui.title}>Mi perfil</Text>
    <View style={{ alignItems: "center", gap: 13 }}><View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Text style={{ color: colors.green, fontSize: 27, fontWeight: "700" }}>{initials(auth.user?.displayName ?? "")}</Text></View><Text style={ui.heading}>{auth.user?.displayName}</Text><Text style={ui.muted}>{auth.user?.email}</Text><Badge>{aiConsent ? "IA real activa" : "Práctica sin IA real"}</Badge></View>
    {error ? <Notice error>{error}</Notice> : null}{message ? <Notice>{message}</Notice> : null}
    <Card><Text style={ui.heading}>Tus datos</Text><Field label="Nombre para mostrar" value={name} onChangeText={setName} maxLength={80} editable={!busy} /><Button title="Guardar cambios" loading={busy} disabled={!name.trim()} onPress={() => void run(async () => { await auth.update(name); }, "Tu perfil se actualizó correctamente.")} /><Text style={ui.muted}>Zona horaria usada para fechas y estadísticas: {auth.user?.timeZone ?? "sin definir"}.</Text><Text style={ui.muted}>Solo recopilamos lo necesario para tu cuenta. No necesitas compartir diagnósticos ni información sensible.</Text></Card>

    <Card>
      <View style={ui.between}><Text style={ui.heading}>Correo electrónico</Text><Badge warning={!verified}>{verified ? "Verificado" : "Sin verificar"}</Badge></View>
      <Text style={ui.muted}>{verified ? "Tu correo está confirmado en esta cuenta." : "Puedes verificar tu correo cuando quieras. No es obligatorio para practicar."}</Text>
      {!verified ? <Button title="Enviar correo de verificación" secondary loading={busy} onPress={() => void requestVerification()} /> : null}
    </Card>

    <Card>
      <View style={ui.between}><Text style={ui.heading}>Procesamiento con IA</Text><Badge warning={!aiConsent}>{aiConsent ? "Activo" : "Inactivo"}</Badge></View>
      <Text style={ui.muted}>{aiConsent
        ? "Tus prácticas nuevas pueden usar Google Gemini. El contenido de la práctica se envía a ese proveedor y puede contener errores; no es una evaluación clínica."
        : "Al revocar este consentimiento, las prácticas nuevas no usarán el modelo real. Las prácticas anteriores no se modifican ni se borran."}</Text>
      {aiConsent ? (revoking
        ? <><Notice error>¿Revocar el procesamiento con IA para prácticas nuevas? Esta acción no puede deshacerse desde la aplicación.</Notice>
          <Button title="Confirmar revocación" danger loading={busy} onPress={() => void revoke()} /><Button title="Cancelar" secondary disabled={busy} onPress={() => setRevoking(false)} /></>
        : <Button title="Revocar procesamiento con IA" secondary disabled={busy} onPress={() => { setRevoking(true); setError(""); setMessage(""); }} />)
        : <Text style={[ui.muted, { fontSize: 12 }]}>Para volver a activarlo, contacta al responsable: la aplicación no ofrece reactivación en esta beta.</Text>}
    </Card>

    <Button title="Cerrar sesión" secondary loading={busy} onPress={() => void run(() => auth.logout())} />
    {!deleting ? <Button title="Eliminar mi cuenta" danger disabled={busy} onPress={() => { setDeleting(true); setError(""); setMessage(""); }} /> : <Card><Text style={ui.heading}>Eliminar cuenta definitivamente</Text><Notice error>Se eliminarán tu cuenta y todas tus conversaciones. Esta acción no se puede deshacer.</Notice><Field label="Contraseña para confirmar eliminación" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" editable={!busy} /><Button title="Confirmar eliminación de mi cuenta" danger disabled={!password} loading={busy} onPress={() => void run(() => auth.remove(password))} /><Button title="Cancelar" secondary disabled={busy} onPress={() => { setDeleting(false); setPassword(""); }} /></Card>}
    <Text style={[ui.muted, { fontSize: 12 }]}>NeuroTalk no realiza diagnósticos ni emite calificaciones sobre tu comunicación.</Text>
  </Page>;
}
