# Contrato REST observado — T01

**Fecha:** 30 de noviembre de 2026.  
**Fuente:** lectura del código local de `neurotalk-api` (`src/app.ts`, `src/auth/`,
`src/practices/`, `src/feedback/`, `src/statistics/`) y de los constantes de
`src/config/limits.ts`. **No** se ejecutaron solicitudes, pruebas ni despliegues.

**Alcance de esta verificación:** resuelve DA-01 y DA-02 y documenta DA-03. Describe
el backend local; no certifica que el servicio desplegado en Render ejecute la misma
versión. Antes de un recorrido real debe compararse con `/api/v1/health` y la versión
desplegada (T28/T29).

## Convenciones confirmadas

| Tema | Comportamiento observado |
| --- | --- |
| Base | `/api/v1`. El cliente ya normaliza el prefijo. |
| Autorización | `Authorization: Bearer <accessToken>` salvo registro, login, refresh, confirmaciones de correo/contraseña y health. |
| Origen/CSRF | `login` y `refresh` con `platform: "web"` exigen `Origin` permitido y `X-CSRF-Token: 1`; si no, 403 `CSRF_REJECTED`. |
| Errores | `{ error: { code, message, requestId } }`. `requestId` viaja **también** en la cabecera `X-Request-Id`. |
| Sin caché | Todas las respuestas llevan `Cache-Control: no-store`. |
| 204 | Sin cuerpo; no debe parsearse como JSON. |
| Listas | `{ items, nextCursor }`. `limit` por defecto 20, máximo 50. |
| UUID | `clientRequestId` y `clientMessageId` son UUID; repetir con otra carga devuelve 409 `IDEMPOTENCY_CONFLICT`. |
| Entradas estrictas | Los cuerpos y las consultas se validan con esquemas estrictos: una clave desconocida invalida la solicitud. |

## Autenticación

| Ruta | Entrada | Respuesta observada |
| --- | --- | --- |
| `POST /auth/register` | `{displayName,email,password,acceptances:{privacyNotice,aiProcessing,adultDeclaration}}` | 201 `{user}`. Falla 400 `CONSENT_REQUIRED` si falta alguna aceptación verdadera; 409 `EMAIL_ALREADY_EXISTS`. No inicia sesión ni devuelve tokens. |
| `POST /auth/login` | `{email,password,platform:"web"\|"android"}` | 200. Web: `{user,accessToken,expiresIn}` y cookie `neurotalk_refresh`. Android: `{user,accessToken,expiresIn,refreshToken}`. 401 `INVALID_CREDENTIALS`. |
| `POST /auth/refresh` | `{platform,refreshToken?}` | Web: `{accessToken,expiresIn}` y cookie rotada, **sin `user`**. Android: incluye `refreshToken`. 401 `UNAUTHENTICATED` si falta/expiró/ya se usó. |
| `POST /auth/logout` | Sin cuerpo, requiere Bearer | 204 y `clearCookie`. Repetir con un token ya revocado devuelve 401. |
| `GET /users/me` | — | 200 `{id,displayName,email,timeZone,emailVerifiedAt,consents:[{type,policyVersion,acceptedAt,revokedAt}]}`. |
| `PATCH /users/me` | `{displayName?,timeZone?}` (al menos uno) | 200 con los datos públicos del usuario, **sin `consents`**. |
| `DELETE /users/me` | `{password}` | 204 y `clearCookie`. 401 `INVALID_CREDENTIALS` si la contraseña no coincide. |
| `DELETE /users/me/consents/:type` | `type` ∈ `PRIVACY_NOTICE`, `AI_PROCESSING`, `ADULT_DECLARATION` | 204. Revoca el consentimiento vigente de ese tipo. |

- `password` exige 12 caracteres y como máximo 72 **bytes** UTF-8; no se recorta.
- `email` se normaliza a minúsculas y se limita a 254 caracteres.
- `consents[].type` usa `AI_PROCESSING`; la vigencia se deduce de `revokedAt: null`.
- Versión de política observada en configuración: `beta-1`.
- **No existe** ninguna ruta para volver a aceptar `AI_PROCESSING` tras revocarlo.

### Correo

| Ruta | Entrada | Respuesta observada |
| --- | --- | --- |
| `POST /auth/verification/request` | Requiere Bearer | 202 sin cuerpo si envió correo; **204 sin cuerpo** si ya estaba verificado; 503 `EMAIL_NOT_CONFIGURED` o `EMAIL_UNAVAILABLE`. |
| `POST /auth/verification/confirm` | `{token}` sin Bearer | 204; 400 `INVALID_TOKEN` (vencido, usado o inexistente, sin distinguir motivo). |
| `POST /auth/password-reset/request` | `{email}` sin Bearer | 202 `{message}` siempre, exista o no la cuenta. |
| `POST /auth/password-reset/confirm` | `{token,newPassword}` sin Bearer | 204, consume el token y revoca todas las sesiones. 400 `INVALID_TOKEN`. |

Los enlaces se construyen en el backend como `APP_WEB_URL/?verify=<token>` y
`APP_WEB_URL/?reset=<token>`, es decir, con query string en la raíz y **no** con hash.
La verificación caduca a las 24 h y la recuperación a los 30 min. Los límites de
solicitud de correo observados son 5 por hora y clave (usuario, IP o IP+correo).

## Prácticas y conversación

### Objeto práctica (DTO)

```
id, scenarioId, scenarioTitle, category, aiRole, difficulty,
provider, providerModel, status, customContext,
userMessageCount, messageCount, remainingUserMessages, limitWarning,
practiceDurationSeconds, feedbackStatus, fallbackMode, hasFeedback,
latestReply: { id, status, errorCode, provider, fallbackReason } | null,
startedAt, pausedAt, finishedAt, pauseReason, finishReason
```

- `provider` es `SIMULATED` o `GEMINI`. **No existe `OPENAI`** en este esquema.
- `providerModel` es `null` cuando el proveedor es simulado.
- `latestReply` corresponde a la operación más reciente, sea cual sea su estado, y
  solo incluye `id`, `status`, `errorCode`, `provider` y `fallbackReason`.
- `remainingUserMessages = 30 - userMessageCount`.

| Ruta | Entrada | Respuesta observada |
| --- | --- | --- |
| `POST /practices` | `{clientRequestId,scenarioId,difficulty,customContext}` | 201 con el objeto práctica; 200 si repite la misma petición; 403 `AI_CONSENT_REQUIRED` sin consentimiento vigente cuando el servidor no está en `SIMULATED`; 404 `NOT_FOUND` si el escenario no está disponible; 409 `PRACTICE_LIMIT_REACHED` con cinco pendientes; 409 `IDEMPOTENCY_CONFLICT` si cambia la configuración. |
| `GET /practices` | `scope`, `status`, `difficulty`, `scenarioId`, `provider`, `from`, `to`, `limit`, `cursor` | `{items,nextCursor}`. `scope` y `status` no pueden combinarse. Cursor opaco `base64url(JSON {id,startedAt})`; inválido → 400 `INVALID_CURSOR`. |
| `GET /practices/:id` | — | Objeto práctica. 404 si no es propia. |
| `GET /practices/:id/messages` | `limit`, `cursor` numérico (secuencia) | Mensajes ordenados por `sequence` ascendente: `{id,role,content,sequence,clientMessageId,createdAt,provider,fallbackReason}`. `provider`/`fallbackReason` son `null` en mensajes `USER`. |
| `POST /practices/:id/messages` | `{clientMessageId,content}` (1–2000 puntos Unicode, sin vacíos) | **202** `{message:{id,role,content,sequence,createdAt}, replyOperationId, practice}`. El `message` de esta respuesta **no incluye `clientMessageId`**. |
| `GET /practices/:id/replies/:operationId` | — | `{id,status,errorCode,provider,fallbackReason,message}` donde `message` es `null` hasta `READY`. |
| `POST /practices/:id/replies/:operationId/retry` | — | 202 con la operación; si ya estaba `READY` no duplica. |
| `POST /practices/:id/pause` | `{reason:"USER_REQUEST"\|"LEFT_CHAT"}` (opcional) | Objeto práctica en `PAUSED`; repetir no falla. |
| `POST /practices/:id/resume` | — | Objeto práctica `ACTIVE`; 409 `PRACTICE_CLOSED` si no está pausada. |
| `POST /practices/:id/finish` | — | 200 práctica en `COMPLETED`, o 202 si queda en `CLOSING` por una respuesta pendiente. |
| `DELETE /practices/:id` | — | 204; 404 si no existe o es ajena. |

Conflictos propios: 409 `PRACTICE_PAUSED`, `PRACTICE_CLOSED`, `REPLY_PENDING`,
`MESSAGE_LIMIT_REACHED`, `IDEMPOTENCY_CONFLICT`, `REPLY_SUPERSEDED`, `PRACTICE_LIMIT_REACHED`.
Error de operación: `errorCode: "BLOCKED"` cuando el proveedor bloquea el contenido.

### Origen y respaldo

- `provider` y `fallbackReason` de una respuesta provienen de la operación que la
  generó; en `SIMULATED` histórico ambos son `SIMULATED`/`null`.
- Motivos de respaldo observados: `QUOTA`, `RATE_LIMIT`, `TIMEOUT`, `EMPTY`, `ERROR` y
  `DEGRADED` para los turnos posteriores a la degradación de la práctica.
- `fallbackMode: true` en la práctica indica que el resto de la sesión usará el
  simulador; no cambia el `provider` declarado de la práctica.

## Resultado y retroalimentación

| Ruta | Respuesta observada |
| --- | --- |
| `GET /practices/:id/result` | `{practice, feedback}` con el feedback cuando existe: `{summary,strengths:[{text,evidence}],practiceAreas:[{text,evidence}],suggestion,fallbackUsed,model,rubricVersion}`. Sin resultado: `{practice, feedback:null, notice}` donde `notice` depende de `practice.feedbackStatus`. |
| `POST /practices/:id/feedback` | 200 `FeedbackView` si el estado resuelto es `READY` o `INSUFFICIENT`; **202** con `FeedbackView` si queda `PENDING`/`PROCESSING`. |
| `POST /practices/:id/feedback/retry` | Igual que el anterior; solo desde `FAILED`. |

`FeedbackView`, tal como lo devuelve este backend:

```
{ status, summary?, strengths?, practiceAreas?, suggestion?,
  fallbackUsed?, model?, errorCode?, notice? }
```

- `status` puede ser `NOT_REQUESTED`, `NOT_AVAILABLE`, `PENDING`, `PROCESSING`,
  `READY`, `FAILED` o `INSUFFICIENT`; el cliente debe tratarlos como unión.
- `model` y `rubricVersion` no se incluyen en `FeedbackView`; `rubricVersion` solo
  aparece en el feedback de `/result`.
- Errores: 409 `PRACTICE_NOT_COMPLETED`, `FEEDBACK_NOT_AVAILABLE` (práctica simulada),
  `FEEDBACK_FAILED`, `FEEDBACK_NOT_RETRYABLE`; 503 `FEEDBACK_NOT_CONFIGURED`.
- **No existe `GET /practices/:id/feedback`.** La lectura es `GET /practices/:id/result`
  (o `GET /practices/:id` para el estado de la práctica).

## Estadísticas

`GET /statistics?provider=SIMULATED|GEMINI&from=...&to=...` — `provider` obligatorio;
cualquier otro valor o clave desconocida devuelve 400.

```
{ period: { from, to, timeZone }, provider, eligibleDefinition,
  totals: { practices, seconds },
  activity: [{ date: "YYYY-MM-DD", practices, seconds }],
  byCategory: [{ category, practices, seconds }],
  byDifficulty: [{ difficulty, practices, seconds }],
  frequentScenario: { scenarioId, title, practices } | null,
  frequentScenarioTie: boolean }
```

- Sin `to`, el fin es el instante actual; sin `from`, se restan 30 días.
- `from` debe ser anterior a `to` (400 `INVALID_RANGE`) y el período no puede superar
  366 días (400 `RANGE_TOO_LARGE`).
- `activity` solo incluye días con práctica y usa la zona del perfil.
- `frequentScenarioTie` es `true` cuando el primero y el segundo escenario tienen el
  mismo número de prácticas; no informa cuántos empatan.
- 503 `STATISTICS_NOT_CONFIGURED` si el módulo no está montado.

## Health

`GET /health` → 200 `{status:"ok", service:"neurotalk-api", mode:"SIMULATED"|"GEMINI"}`.
Confirma que Express responde y el modo configurado; no prueba PostgreSQL, correo ni
cuotas. La verificación de conexión real es mediante un flujo autenticado.

## Diferencias con el cliente actual (`neurotalk-app`)

| Punto | Estado actual del cliente | Consecuencia |
| --- | --- | --- |
| `Practice.provider` | Declara `"SIMULATED" \| "OPENAI"` | Debe pasar a `SIMULATED \| GEMINI` (T04). |
| `Practice` | No tipa `providerModel`, `fallbackMode` ni `hasFeedback` | Añadir en T04 y usar en UI (T19/T22). |
| `Message` | Sin `provider` ni `fallbackReason` | El chat no puede mostrar el respaldo (T19). |
| `PracticeResult` | `feedback: null` fijo | El feedback real llega por `/result` (T20/T21). |
| Registro | Envía `{displayName,email,password}` | El backend exige `acceptances`; el registro falla hoy con 400 (T10). |
| Lectura de feedback | No implementada | Usar `/result`; no existe GET de feedback (T20). |
| `X-Request-Id` | Se lee de la cabecera | El cuerpo del error también lo trae; usar ambas fuentes (T05). |
| Cursor de prácticas | Se reenvía opaco | Correcto: no interpretarlo en el cliente. |

## Dudas resueltas y pendientes

- **DA-01 — Resuelta (fuente local).** Las representaciones anteriores son las del
  código actual; los párrafos históricos de `api.md` (filtros y feedback "no
  implementados") describen una versión anterior. Antes de producción, comparar con el
  servicio desplegado.
- **DA-02 — Resuelta.** No existe `GET /practices/:id/feedback`; la lectura es
  `GET /practices/:id/result`.
- **DA-03 — Resuelta (evidencia de código).** No hay ruta de reaceptación de
  `AI_PROCESSING`; el cliente solo puede revocar y explicar el efecto. Si se desea
  reactivar la IA desde la web, requiere cambio de backend fuera de este alcance.
- **DA-04 — Pendiente.** El ciclo de consultas tras agotarse las esperas acordadas
  sigue necesitando decisión del responsable.
- **DA-05 — Pendiente.** Precedencia entre `verify` y `reset`, y trato del token
  abierto con una sesión de otra cuenta.
- **DA-06 — Pendiente.** Textos y versiones/enlaces de los tres avisos.
