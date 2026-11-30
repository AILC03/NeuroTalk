# Evidencia — Verificación del cliente web contra producción

**Fecha:** 30 de noviembre de 2026.  
**Cliente:** `https://neurotalk.vercel.app` (bundle anterior a la beta).  
**Backend:** `https://neurotalkapi.onrender.com`, `mode: "GEMINI"`.  
**Ejecutado por:** agente, con autorización del responsable.  
**Cuenta:** ficticia, creada y eliminada en la misma jornada.

No se registran tokens, cookies, contraseñas ni contenido de conversación en esta
evidencia.

## Entorno comprobado

| Comprobación | Resultado |
| --- | --- |
| `GET /api/v1/health` | 200 · `mode: "GEMINI"` |
| Preflight `OPTIONS /auth/login` desde `https://neurotalk.vercel.app` | 204 con `Access-Control-Allow-Origin` de ese origen |
| Sitio publicado | 200, bundle `index-258d79fd…js`, apunta a `neurotalkapi.onrender.com` |
| Bundle publicado incluye consentimientos | **No**: es una versión anterior a la beta |

## Registro, sesión y perfil

| Paso | Resultado |
| --- | --- |
| `POST /auth/register` con las tres aceptaciones | 201 |
| `GET /users/me` | `emailVerifiedAt: null`; consentimientos `PRIVACY_NOTICE`, `AI_PROCESSING`, `ADULT_DECLARATION`, todos `beta-1` |
| `POST /auth/login` (`platform: "web"`) | 200; access token; refresh **solo** por cookie |
| Cookie `neurotalk_refresh` | El servidor la emite (`Set-Cookie` presente) |
| Cookie en el navegador tras iniciar sesión desde Vercel | **Ninguna**: el navegador descarta la cookie de terceros |
| Recarga de la página publicada | **Sesión no restaurada** |
| Cierre de sesión | 204; al recargar vuelve al acceso |
| `DELETE /users/me` | 204; después `POST /auth/login` responde 401 |

## Conversación y retroalimentación reales

| Paso | Resultado |
| --- | --- |
| `POST /practices` | 201 · `provider: "GEMINI"` · `providerModel: "gemini-3.5-flash-lite"` |
| Tres `POST /practices/:id/messages` | 202; las tres operaciones terminaron `READY` con `provider: "GEMINI"` y sin motivo de respaldo |
| `POST /practices/:id/finish` | 200 |
| `POST /practices/:id/feedback` | 200 · `status: "READY"` |
| `GET /practices/:id/result` | Feedback presente (fortalezas, aspectos y recomendación) |
| `GET /statistics?provider=GEMINI` | 1 práctica · 27 s · zona `America/Tijuana` |

## Correo

| Paso | Resultado |
| --- | --- |
| `POST /auth/verification/request` | **503 `EMAIL_UNAVAILABLE`** |
| `POST /auth/password-reset/request` | 202 genérico (no revela si la cuenta existe; tampoco confirma entrega) |

El correo está configurado en el servidor —de otro modo respondería `EMAIL_NOT_CONFIGURED`—
pero el envío falla. Coincide con el riesgo documentado: Brevo bloquea la IP de Render
hasta autorizarla, o la clave del servicio no es válida. **No se recibió ningún correo.**

## Incidencia durante las pruebas

Tras varias corridas se recibió `429 RATE_LIMITED` en las rutas de autenticación desde la
IP del equipo. Es el límite documentado del backend (30 solicitudes por IP cada 15
minutos), no un defecto del cliente. La verificación de los atributos `Secure` de la cookie
quedó pendiente de repetir tras ese límite.

## Qué queda pendiente

1. Repetir la comprobación de atributos de la cookie y la restauración de sesión en un
   navegador sin bloqueo de terceros, o con dominio propio / proxy del mismo origen.
2. Corregir el envío de correo en Render (clave de Brevo y lista de IPs permitidas) y
   repetir verificación y recuperación de extremo a extremo.
3. Publicar una exportación web que incluya la integración beta (consentimientos, feedback,
   actividad y enlaces de correo); el bundle actual es anterior.

Esta evidencia **no** declara cumplida la sesión web entre dominios ni el correo en
producción, y no incluye pruebas Android.
