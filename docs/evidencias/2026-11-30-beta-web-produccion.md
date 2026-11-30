# Evidencia — Verificación del cliente web contra producción

**Fecha:** 30 de noviembre de 2026 (dos corridas: build anterior y build publicado ese día).  
**Cliente:** `https://neurotalk.vercel.app`.  
**Backend:** `https://neurotalkapi.onrender.com`, `mode: "GEMINI"`.  
**Ejecutado por:** agente, con autorización del responsable.  
**Cuentas:** ficticias, creadas y eliminadas en la misma jornada.

Esta evidencia no incluye tokens, contraseñas ni contenido de conversación. De las
cookies solo se registran sus atributos.

## Entorno comprobado

| Comprobación | Resultado |
| --- | --- |
| `GET /api/v1/health` | 200 · `mode: "GEMINI"` |
| Preflight `OPTIONS /auth/login` desde `https://neurotalk.vercel.app` | 204 con `Access-Control-Allow-Origin` de ese origen |
| Build publicado al inicio | `index-258d79fd…`, anterior a la beta (sin consentimientos) |
| Build publicado tras integrar `main` | `index-9ea60b41…`, con consentimientos y estados beta |

La primera corrida usó el build **anterior**; la segunda, el build **nuevo**. Los
hallazgos de sesión se repitieron en ambos.

## Registro, sesión y perfil

| Paso | Resultado |
| --- | --- |
| `POST /auth/register` con las tres aceptaciones | 201 |
| `GET /users/me` | `emailVerifiedAt: null`; `PRIVACY_NOTICE`, `AI_PROCESSING` y `ADULT_DECLARATION` en `beta-1` |
| `POST /auth/login` (`platform: "web"`) | 200; access token; refresh **solo** por cookie |
| Atributos de `neurotalk_refresh` (tras corregir `NODE_ENV` en Render) | `Path=/api/v1/auth; HttpOnly; Secure; SameSite=None` |
| Cookie guardada por el navegador desde Vercel | **Sí** |
| Recarga del sitio con el build nuevo | **Sesión restaurada** |
| Recarga con el build anterior (antes de corregir `NODE_ENV`) | No se restauraba |
| `DELETE /users/me` | 204; `POST /auth/login` posterior responde 401 |

La corrección de `NODE_ENV=production` en Render fue determinante: la cookie pasó de
`httponly; samesite=lax` (sin `Secure`) a `HttpOnly; Secure; SameSite=None`, y con ello el
navegador la conservó y la renovación tras recargar funcionó.

Comprobado con `e2e/production.spec.ts` contra el sitio publicado y el backend real, en Edge
headless, con una cuenta ficticia creada y eliminada en la misma ejecución. Sigue siendo
una prueba de **un** navegador: la política de cookies de terceros puede variar entre
navegadores y configuraciones.

## Conversación y retroalimentación reales

| Paso | Resultado |
| --- | --- |
| `POST /practices` | 201 · `provider: "GEMINI"` · `providerModel: "gemini-3.5-flash-lite"` |
| Tres `POST /practices/:id/messages` | 202; las tres operaciones `READY` con GEMINI y sin respaldo |
| `POST /practices/:id/finish` | 200 |
| `POST /practices/:id/feedback` | 200 · `status: "READY"` |
| `GET /practices/:id/result` | Feedback presente |
| `GET /statistics?provider=GEMINI` | 1 práctica · 27 s · `America/Tijuana` |

## Correo

| Paso | Resultado |
| --- | --- |
| `POST /auth/verification/request` (con IP bloqueada) | **503 `EMAIL_UNAVAILABLE`** |
| `POST /auth/password-reset/request` | 202 genérico, sin confirmar entrega |

Tras autorizar la IP del servicio en Brevo, el responsable **recibió el correo de
recuperación** y completó el cambio de contraseña. Comprobación independiente del agente:
el acceso con la contraseña anterior responde **401**, coherente con un restablecimiento
aplicado y con la revocación de sesiones.

**No quedó verificado por separado** el correo de verificación de la cuenta: la solicitud
posterior al arreglo no llegó a ejecutarse por el límite de autenticación. No se afirma que
`emailVerifiedAt` haya cambiado.

## Incidencias

- **Límite de autenticación:** varias corridas recibieron `429 RATE_LIMITED` (30
  solicitudes por IP cada 15 minutos). No es un defecto del cliente y no se insiste para no
  agravar el límite.
- **Token en la salida de una prueba:** una ejecución fallida imprimió el valor de la
  cookie de una cuenta ficticia. La sesión ya estaba revocada (el borrado de la cuenta
  respondió 204; reutilizar el token devolvió 401). Se corrigió la prueba para comparar
  solo los atributos y no volver a mostrar el valor.

## Pendientes

1. Confirmar el correo de **verificación** en producción: la recuperación ya se confirmó,
   pero el enlace de verificación no se probó después del arreglo de Brevo.
2. Repetir la restauración de sesión en un navegador normal (no headless) y, si se desea,
   registrar el resultado por navegador. La prueba actual usa Edge headless.
3. Revisar legalmente el aviso de privacidad y publicarlo en una URL estable enlazada desde
   el registro.

La cuenta de prueba con el correo del responsable fue eliminada por él mismo; la prueba
automatizada crea y borra sus propias cuentas ficticias.

`e2e/production.spec.ts` ya **pasa** con este entorno. Si la configuración volviera a
degradarse, la suite fallaría de nuevo.

