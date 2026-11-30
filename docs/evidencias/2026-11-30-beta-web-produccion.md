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
| Atributos de `neurotalk_refresh` | `max-age=604800; path=/api/v1/auth; expires=…; httponly; samesite=lax` |
| `Secure` | **Ausente** |
| `SameSite` | **`Lax`**, no `None` |
| Cookie guardada por el navegador desde Vercel | **Ninguna** |
| Recarga del sitio | **Sesión no restaurada**, con el build anterior y con el nuevo |
| `DELETE /users/me` | 204; `POST /auth/login` posterior responde 401 |

Conclusión: el fallo de sesión no proviene del frontend. Hay dos causas independientes:

1. **Configuración del backend en Render:** `Secure` y `SameSite=None` solo se emiten con
   `NODE_ENV=production`. Lo observado indica que el servicio no está en ese modo o que
   ejecuta código anterior a la corrección de cookies.
2. **Cookies de terceros:** el navegador descarta la cookie entre `vercel.app` y
   `onrender.com`. Incluso con los atributos correctos, `SameSite=Lax` impide enviarla en
   la renovación entre sitios.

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

1. Configurar `NODE_ENV=production` en Render y confirmar que emite `Secure` y
   `SameSite=None`.
2. Resolver el bloqueo de cookies de terceros (dominio propio con API en subdominio, o
   proxy del mismo origen) y repetir la restauración de sesión en navegador normal.
3. Confirmar el correo de verificación tras el arreglo de Brevo y eliminar la cuenta de
   prueba (`angellopez030404@gmail.com`), cuya contraseña cambió durante el recorrido.
4. Registrar si el navegador probado fue headless, porque su política de cookies puede ser
   más estricta que la de un usuario.

`e2e/production.spec.ts` deja los dos casos de sesión **fallando a propósito** mientras no
se cumplan; si el entorno mejora, pasarán sin cambios.
