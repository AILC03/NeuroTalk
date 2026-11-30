import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { api } from "../../lib/api";
import { Brand, Button, Card, Checkbox, Field, Notice, Page, ui } from "../../components/ui";
import { colors } from "../../theme/tokens";
import { useAuth } from "./AuthProvider";
import { emptyAcceptances, validateCredentials, type Acceptances, type CredentialErrors } from "./validation";

/** Textos aprobados en docs/avisos-consentimiento.md (versión beta-1). */
const consentOptions: { key: keyof Acceptances; label: string; description: string }[] = [
  { key: "privacyNotice", label: "Aviso de privacidad (beta-1)", description: "He leído y acepto el Aviso de privacidad de NeuroTalk, versión beta-1." },
  { key: "aiProcessing", label: "Procesamiento con IA", description: "Acepto que el contenido de mis prácticas se envíe a Google Gemini para generar respuestas y retroalimentación. Entiendo que pueden contener errores y no constituyen atención ni diagnóstico clínico." },
  { key: "adultDeclaration", label: "Mayoría de edad", description: "Declaro que tengo 18 años o más." },
];

export function AuthScreen() {
  const auth = useAuth();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const register = mode === "register";
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [acceptances, setAcceptances] = useState<Acceptances>(emptyAcceptances);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const [fields, setFields] = useState<CredentialErrors>({}); const submitting = useRef(false);
  function toggle(key: keyof Acceptances, checked: boolean) {
    setAcceptances((current) => ({ ...current, [key]: checked }));
    setFields((current) => ({ ...current, acceptances: undefined }));
  }
  async function submit() {
    if (submitting.current) return;
    if (mode === "forgot") {
      setError("");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) {
        setFields({ email: "Escribe el correo de tu cuenta." }); return;
      }
      setFields({}); submitting.current = true; setBusy(true); setMessage("");
      try {
        await api.requestPasswordReset(email.trim());
        setMessage("Si el correo está registrado, recibirás un enlace de recuperación. Revisa también la carpeta de correo no deseado.");
        setMode("login");
      } catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo procesar la solicitud."); }
      finally { submitting.current = false; setBusy(false); }
      return;
    }
    const invalid = validateCredentials({ name, email, password, acceptances }, register);
    setFields(invalid); setError("");
    if (Object.keys(invalid).length) return;
    submitting.current = true;
    setBusy(true); setError(""); setMessage("");
    try {
      if (register) {
        await api.register(name, email, password, acceptances);
        setMode("login"); setAcceptances(emptyAcceptances);
        setMessage("Cuenta creada. Ya puedes iniciar sesión con tu correo y contraseña.");
      } else await auth.login(email, password);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo iniciar sesión."); }
    finally { submitting.current = false; setBusy(false); setPassword(""); }
  }
  const visibleError = fields.acceptances;
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}><Page>
    <View style={{ width: "100%", maxWidth: 440, alignSelf: "center", flex: 1, gap: 28, paddingVertical: 14 }}>
      <Brand />
      <View style={{ flex: 1, minHeight: 48 }} />
      <Card style={{ padding: 28, borderRadius: 30, gap: 22 }}>
        <View style={{ gap: 10, alignItems: "center" }}><Text accessibilityRole="header" style={[ui.title, { color: colors.green, textAlign: "center", fontStyle: "italic" }]}>{mode === "register" ? "Tu espacio para\npracticar comienza aquí." : mode === "forgot" ? "Recupera tu\nacceso." : "Bienvenido a\nNeuroTalk."}</Text><Text style={[ui.muted, { textAlign: "center" }]}>{mode === "forgot" ? "Te enviaremos un enlace para elegir una nueva contraseña." : "Practica tu comunicación con confianza."}</Text></View>
        {auth.notice && !message ? <Notice>{auth.notice}</Notice> : null}
        {message ? <Notice>{message}</Notice> : null}{error ? <Notice error>{error}</Notice> : null}
        {register ? <Field label="Nombre para mostrar" placeholder="¿Cómo quieres que te llamemos?" value={name} onChangeText={setName} maxLength={80} editable={!busy} autoComplete="name" error={fields.name} /> : null}
        <Field label="Correo electrónico" placeholder="Ingresa tu correo" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" editable={!busy} error={fields.email} />
        {mode !== "forgot" ? <Field label="Contraseña" placeholder="Ingresa tu contraseña" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" editable={!busy} autoComplete={register ? "new-password" : "current-password"} onSubmitEditing={() => { if (!busy && email.trim() && password) void submit(); }}
          error={fields.password} hint={register ? "Mínimo 12 caracteres; máximo 72 bytes. Usa una contraseña exclusiva para las pruebas." : undefined} /> : null}
        {register ? <View style={{ gap: 10 }}>
          <Text style={ui.label}>Para crear tu cuenta</Text>
          {consentOptions.map((option) => <Checkbox key={option.key} label={option.label} description={option.description}
            checked={acceptances[option.key]} onChange={(checked) => toggle(option.key, checked)} disabled={busy} error={Boolean(visibleError)} />)}
          {visibleError ? <Text accessibilityLiveRegion="polite" style={{ color: colors.danger, lineHeight: 20, fontSize: 13 }}>{visibleError}</Text> : null}
        </View> : null}
        <Button title={mode === "register" ? "Crear cuenta" : mode === "forgot" ? "Enviar enlace de recuperación" : "Iniciar sesión"} loading={busy} disabled={!email.trim() || (mode !== "forgot" && !password) || (register && !name.trim())} arrow onPress={() => void submit()} />
        {mode === "login" ? <Button title="¿Olvidaste tu contraseña?" secondary disabled={busy} onPress={() => { setMode("forgot"); setPassword(""); setError(""); setMessage(""); setFields({}); }} /> : null}
        <Button title={mode === "login" ? "¿No tienes cuenta? Regístrate" : "Volver al acceso"} secondary disabled={busy} onPress={() => { setMode(mode === "login" ? "register" : "login"); setPassword(""); setError(""); setMessage(""); setFields({}); }} />
      </Card>
      <View style={{ flex: 1, minHeight: 24 }} />
      <Text style={[ui.muted, { fontSize: 12, textAlign: "center" }]}>Un espacio de práctica, sin diagnósticos. Para mayores de 18 años.</Text>
      <Text style={[ui.muted, { fontSize: 12, textAlign: "center" }]}>Práctica con datos ficticios. No compartas diagnósticos, información sensible ni datos de otras personas.</Text>
    </View>
  </Page></KeyboardAvoidingView>;
}
