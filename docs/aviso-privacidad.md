# Aviso de privacidad — NeuroTalk (versión `beta-1`)

> **Borrador técnico.** Describe lo que el sistema hace realmente hoy y debe revisarse
> antes de publicarse como aviso legal. Los campos entre corchetes los completa el
> responsable. No sustituye asesoría legal.

**Versión:** `beta-1`. Coincide con la versión que el backend registra en
`UserConsent.policyVersion`. **Vigente desde:** 30 de noviembre de 2026.

## Responsable

- **Responsable:** Ángel López
- **Contacto para privacidad:** angellopez030404@gmail.com
- **Proyecto:** NeuroTalk, práctica de comunicación con retroalimentación asistida por IA.
- **Naturaleza:** proyecto escolar. No es un servicio clínico ni sustituye atención
  profesional.

## Qué datos tratamos

| Categoría | Datos | Origen |
| --- | --- | --- |
| Cuenta | Nombre para mostrar, correo electrónico, zona horaria, estado de verificación del correo | Registro y perfil |
| Credenciales | Contraseña cifrada con bcrypt (nunca se guarda en claro) y sesiones con hash del refresh | Acceso |
| Consentimientos | Tipo, versión de política, fecha de aceptación y, si aplica, de revocación | Registro y perfil |
| Prácticas | Escenario, dificultad, contexto opcional que tú escribas, fechas, duración y contadores | Uso de la app |
| Conversación | Mensajes que escribes y respuestas generadas, con su origen (modelo real o simulador) | Uso de la app |
| Retroalimentación | Resumen, fortalezas, aspectos, recomendación y citas de tus mensajes | Solicitud manual |
| Correo transaccional | Hash del token de verificación o recuperación y su caducidad | Solicitud de correo |
| Técnicos | Identificador de solicitud y registros de error sin contenido sensible | Operación |

**No solicitamos** diagnósticos, datos de salud, información de terceros ni documentos de
identidad. El contexto de práctica es opcional y se te pide inventarlo.

## Para qué los usamos

1. Crear y mantener tu cuenta, autenticarte y proteger la sesión.
2. Registrar tu participación en las prácticas y mostrarte tu historial y actividad.
3. Enviar el contenido necesario a Google Gemini para generar respuestas del personaje y
   la retroalimentación que solicites.
4. Enviar correos transaccionales de verificación y recuperación mediante Brevo.
5. Calcular estadísticas descriptivas de tu propia actividad.
6. Atender solicitudes de soporte y cumplir obligaciones aplicables.

No usamos tus datos para publicidad, venta, perfilado comercial ni decisiones
automatizadas con efectos legales.

## Con quién se comparten

| Proveedor | Función | Qué recibe |
| --- | --- | --- |
| Google (Gemini) | Generar respuestas y retroalimentación | Escenario, dificultad, contexto opcional y los mensajes necesarios de la práctica. **No** se envían correo, nombre ni identificadores de cuenta. |
| Brevo | Enviar correos de verificación y recuperación | Tu correo, tu nombre para mostrar y el enlace con token |
| Render | Alojar la API | Datos necesarios para operar el servicio |
| Supabase | Base de datos PostgreSQL | Datos de cuenta, prácticas, mensajes y feedback |
| Vercel | Alojar el cliente web | Solo sirve el sitio; no recibe tus credenciales |

Estos proveedores pueden tratar datos fuera de tu país. Las condiciones del **nivel
gratuito** de Gemini pueden permitir el uso del contenido para mejorar sus productos;
consulta sus términos vigentes antes de escribir información real. Por eso la beta se
limita a **datos ficticios**.

## Conservación y eliminación

- Los datos de cuenta y prácticas se conservan mientras la cuenta exista.
- Al eliminar la cuenta se borran en cascada sus prácticas, mensajes, retroalimentación,
  consentimientos, sesiones y tokens de acción.
- Las sesiones vencidas o revocadas y los tokens consumidos se purgan de forma oportunista
  después de siete días.
- Si solicitas un correo, el enlace caduca: verificación en 24 horas, recuperación en
  30 minutos, y solo puede usarse una vez.

## Tus decisiones

- **Consentimiento de IA:** puedes revocarlo en tu perfil. Aplica a prácticas **nuevas**;
  las anteriores no se modifican ni se borran. En esta beta no existe reactivación desde
  la aplicación: solicítala al contacto de privacidad.
- **Aviso de privacidad y mayoría de edad:** se aceptan al registrarte y quedan
  registrados con fecha y versión.
- **Acceso y rectificación:** puedes cambiar tu nombre y zona horaria en el perfil.
- **Eliminación:** puedes borrar prácticas concretas o toda tu cuenta desde la aplicación.
- **Otros derechos:** escribe al contacto de privacidad indicando tu solicitud. Podría
  pedirse una verificación de identidad razonable.

## Límites del servicio

- Las respuestas y la retroalimentación pueden ser **incorrectas o incompletas**.
  No son diagnóstico, terapia, evaluación clínica ni calificación de tu comunicación.
- No hay puntuaciones ni comparaciones con otras personas.
- Si el modelo real no está disponible, la práctica puede usar un simulador y la interfaz
  lo indica.
- La verificación del correo es opcional para practicar en esta beta.

## Menores de edad

El servicio es para personas de 18 años o más. Si detectas una cuenta de un menor,
repórtala al contacto de privacidad para eliminarla.

## Cambios

Si cambian los datos tratados o los proveedores, se publicará una nueva versión del aviso
con otra etiqueta (por ejemplo `beta-2`) y se volverá a solicitar aceptación cuando
corresponda.

## Pendientes antes de considerarlo definitivo

1. Confirmar el nombre completo del responsable si «Ángel López» debe figurar de otro modo.
2. Revisar el texto con criterios legales aplicables (por ejemplo, LFPDPPP en México si
   corresponde).
3. Confirmar las condiciones vigentes del nivel gratuito de Google Gemini.
4. Publicar el aviso en una URL estable y enlazarlo desde las casillas de registro.
