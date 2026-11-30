# Registro de desarrollo del cliente

## 2026-11-30 — T29 y T30 cerradas: correo verificado y veredicto final

Se creó una cuenta de prueba con el correo autorizado, se solicitó la verificación (202) y
el responsable abrió el enlace desde el navegador. Comprobación independiente en el
servidor: `GET /users/me` devolvió `emailVerifiedAt: true`, con los tres consentimientos en
`beta-1`. La cuenta se eliminó después (204) y el acceso posterior respondió 401.

Con Gemini, feedback, estadísticas, recuperación y verificación confirmados, se redactó
`specs/001-beta-web-integration/validacion.md`: matriz de los 50 RF y 9 RNF con evidencia y
resultado.

**Veredicto: cumplida con observaciones.** Doce requisitos quedan parciales porque el
entorno no permitió provocar esos estados (respaldo real, bloqueo del proveedor,
`REPLY_SUPERSEDED`, participación insuficiente, límites de prácticas y mensajes, conflicto
de idempotencia, segunda página de historial, estadísticas de SIMULATED y revocación real de
IA). Tampoco hay pruebas Android, la cobertura de navegador es Edge headless y la auditoría
mantiene alertas transitivas.

No se declara la beta como producto publicable: es una entrega escolar verificada en sus
recorridos principales.

## 2026-11-30 — T28 cerrada: sesión web verificada en producción

Tras corregir `NODE_ENV=production` en Render, la cookie de refresh pasa a
`Path=/api/v1/auth; HttpOnly; Secure; SameSite=None`. Con el build publicado de la beta, el
navegador la conserva y **la sesión se restaura al recargar** el sitio.

`e2e/production.spec.ts` (2/2) contra `neurotalk.vercel.app` y `neurotalkapi.onrender.com`
verifica: emisión de la cookie con atributos correctos, ausencia del refresh en el cuerpo,
login desde la interfaz publicada, restauración tras recarga y limpieza de la cuenta
ficticia. Navegador: Edge headless. No es una prueba exhaustiva de todos los navegadores.

El responsable eliminó su cuenta de prueba manualmente. Queda pendiente confirmar el
**correo de verificación** en producción (la recuperación ya se confirmó) y la revisión
legal del aviso de privacidad.

## 2026-11-30 — Cierre de la jornada: correo confirmado y estado real de la entrega

El responsable autorizó la IP del servicio en Brevo y confirmó la llegada del **correo de
recuperación**, además de completar el cambio de contraseña desde la web. Verificación
independiente: el acceso con la contraseña anterior responde **401**, coherente con el
restablecimiento aplicado y con la revocación de todas las sesiones que exige el contrato.

Quedan dos huecos que no se declaran resueltos:

1. **Correo de verificación:** no se confirmó por separado después del arreglo de Brevo.
   La solicitud posterior no llegó a ejecutarse por el límite de autenticación.
2. **Cuenta de prueba:** `angellopez030404@gmail.com` sigue existiendo y su contraseña
   cambió durante el recorrido, así que el agente ya no puede eliminarla. Debe borrarse
   desde *Perfil → Eliminar mi cuenta* o indicarse cómo proceder.

### Estado de la integración beta

- Publicada en `main` y desplegada en Vercel (bundle con consentimientos, feedback y
  actividad).
- Verificado en producción: registro con consentimientos, perfil, práctica real con Gemini,
  feedback `READY`, estadísticas y correo de recuperación.
- **No verificado:** restauración de sesión entre Vercel y Render. La cookie se emite con
  `SameSite=Lax` y sin `Secure`, lo que apunta a `NODE_ENV` en Render, y el navegador
  además bloquea cookies de terceros. `e2e/production.spec.ts` falla a propósito.
- Pruebas locales: typecheck, 59 unitarias, exportación web y 9 E2E aprobadas por suite.
- Aviso de privacidad en borrador `beta-1` con responsable y contacto; falta revisión legal
  y publicarlo en una URL enlazada desde el registro.

No se declara la spec cumplida: T28 sigue abierta y T30 no puede emitir un veredicto
favorable mientras la sesión web no funcione en el entorno publicado.

## 2026-11-30 — Segunda verificación con el build publicado de la beta

Tras publicar `main`, Vercel generó el bundle `index-9ea60b41…`, que ya contiene
consentimientos, actividad y estados de feedback. Repetí la prueba de sesión con **ese**
build, no con el anterior.

Resultado: la sesión sigue sin restaurarse, y ahora con una causa concreta. La cookie se
emite como `max-age=604800; path=/api/v1/auth; expires=…; httponly; samesite=lax`:
**falta `Secure` y `SameSite` es `Lax` en lugar de `None`**. Eso solo ocurre si Render no
corre con `NODE_ENV=production` o si ejecuta código anterior a la corrección de cookies.
Además, el navegador no guardó la cookie entre `vercel.app` y `onrender.com`.

Por tanto, el fallo no es del frontend nuevo: hay una configuración del backend y un
bloqueo de cookies de terceros. `e2e/production.spec.ts` deja ambos casos **fallando a
propósito** hasta que se corrijan; si el entorno mejora, pasarán sin cambios.

Incidencia de la corrida: una prueba fallida imprimió el valor de la cookie de una cuenta
ficticia. La sesión ya estaba revocada (borrado 204; reutilizar el token devolvió 401). La
prueba se corrigió para comparar solo atributos y no volver a mostrar el valor.

La evidencia se actualizó en `docs/evidencias/2026-11-30-beta-web-produccion.md`. T28 sigue
abierta; T29 espera el reintento del correo.

## 2026-11-30 — Publicación de la integración beta en `main`

Con autorización explícita del responsable se integró `dev` en `main` y se publicó en el
remoto, para que Vercel genere una exportación nueva con la integración beta. La rama
contenía 31 commits con la spec, el plan, las tareas, los cambios de cliente y las
pruebas; `main` no tenía commits ausentes en `dev`, por lo que la integración fue directa.

Estado de la entrega al publicar:

- `npm run typecheck`, 59 pruebas unitarias, exportación web y 9 E2E aprobadas por suite.
- **T28 abierta:** la cookie entre Vercel y Render no se guardó en Edge headless con el
  build *anterior*. La medición debe repetirse con el despliegue nuevo.
- **T29 parcial:** Gemini real verificado en producción; el correo falló con
  `EMAIL_UNAVAILABLE` por la IP de Brevo. Queda reintentar tras la corrección del
  responsable y confirmar los enlaces.
- Aviso de privacidad en borrador `beta-1`, con responsable y contacto; falta revisión
  legal y publicación en una URL estable.

Publicar el código no cierra esas tareas ni autoriza afirmar que la sesión entre dominios
o el correo funcionan.

## 2026-11-30 — Verificación en producción y aviso de privacidad (borrador)

Con autorización del responsable se ejecutó el recorrido contra el despliegue real, usando
una cuenta ficticia creada y eliminada en la misma jornada.

- **Backend:** `mode: GEMINI`; preflight CORS permitido desde `neurotalk.vercel.app`.
- **Registro y perfil:** 201 con las tres aceptaciones; `beta-1` registrada en las tres;
  correo sin verificar.
- **Gemini real:** práctica creada con `providerModel: gemini-3.5-flash-lite`; tres turnos
  `READY` con proveedor GEMINI y sin respaldo; cierre 200; feedback `READY`; estadísticas
  con 1 práctica, 27 s y zona `America/Tijuana`.
- **Sesión entre dominios:** el servidor emite `neurotalk_refresh`, pero el navegador no la
  guarda; tras recargar, la sesión **no** se restaura. Es la limitación de cookies de
  terceros ya documentada, no un fallo del cliente.
- **Correo:** `POST /auth/verification/request` respondió **503 `EMAIL_UNAVAILABLE`** y no
  llegó ningún mensaje; la recuperación mantuvo su 202 genérico. El correo está
  configurado, pero el envío falla (Brevo/IP en Render).
- **Limpieza:** cuenta eliminada con 204; el acceso posterior respondió 401.
- Durante las corridas se alcanzó `429 RATE_LIMITED` en autenticación desde la IP del
  equipo; no se insiste para no agravar el límite.

Se añadió `e2e/production.spec.ts` y `playwright.production.config.ts`, que solo se
ejecutan con `E2E_PRODUCTION=1`. La restauración de sesión queda como **fallo esperado**
documentado; si el entorno mejora, la prueba lo reportará como inesperado.

También se redactó `docs/aviso-privacidad.md` (borrador técnico `beta-1`) con datos
tratados, proveedores, conservación, derechos y límites. Faltan responsable, contacto y
revisión legal; no se publicó ni se enlazó todavía.

**Mis T28 y T29 siguen abiertas**: sesión entre dominios bloqueada y correo sin corregir.
La evidencia completa está en `docs/evidencias/2026-11-30-beta-web-produccion.md`.

## 2026-11-30 — T27: verificación completa y revisión de dependencias

Corrida real de esta iteración, con el backend aislado del contenedor y en modo
`SIMULATED`:

| Comprobación | Resultado |
| --- | --- |
| `npm run typecheck` | Sin errores |
| `npm test` | 59 aprobadas, 0 fallidas, 0 omitidas |
| `npm run build:web` | Exportación correcta en `dist` |
| `npm run test:e2e:web` | 2/2 aprobadas |
| `npm run test:e2e:session` | 5/5 aprobadas |
| `npm run test:e2e:a11y` | 2/2 aprobadas |
| Archivos rastreados | Sin claves ni secretos; solo `.env.example`; `dist/` y `test-results/` fuera de Git |
| `npm audit` | 3 altas y 4 moderadas, todas transitivas |

Las alertas de dependencias se documentaron en `docs/seguridad-dependencias.md` con su
origen y uso real; no se aplicaron actualizaciones forzadas. **No se autoriza publicar**
por el hecho de tener estas pruebas en verde.

No se probaron cookies entre Vercel y Render, Gemini real, Brevo ni Android: eso requiere
las tareas y autorizaciones posteriores.

## 2026-11-30 — T26: accesibilidad y web estrecha (E2E real)

Se añadió `e2e/accessibility.spec.ts` con dos casos, ambos aprobados en Edge headless:

- Registro a 390×844: foco por Tab con etiqueta accesible, errores por campo con
  `aria-invalid`, mensaje específico de consentimientos faltantes, casillas activadas con
  Espacio y ausencia de desbordamiento horizontal.
- Chat a 1366×900: texto escrito con teclado, envío con Enter sobre el botón enfocado,
  mensaje visible, aviso textual del proveedor y sin desbordamiento.

**Defecto encontrado y corregido:** las casillas no se activaban con Espacio, solo con
Enter. React Native Web no aplica el patrón ARIA por sí solo, así que `Checkbox` ahora
escucha `keydown` en web y respeta `disabled`. Enter sigue funcionando.

Total acumulado de E2E: 9 casos aprobados por suite (2 generales + 5 de sesión + 2 de
accesibilidad). Cada suite se ejecuta con su propio backend por el límite de autenticación.
No es una prueba Android ni valida cookies entre dominios.

## 2026-11-30 — T25: suites E2E separadas y aislamiento verificado

Se comprobaron las tres guardias del backend de pruebas: sin `TEST_DATABASE_URL`, con una
base sin sufijo `_test` y con un host remoto, el arranque se detiene con mensaje explícito.
El servidor E2E solo usa la base local del contenedor y corre en `SIMULATED`: no consume
Gemini ni envía correos.

`e2e/support.ts` concentra alta, acceso y limpieza de cuentas ficticias; `e2e/web.spec.ts`
lo reutiliza. Se añadieron los comandos `test:e2e:web` y `test:e2e:session`, porque el
backend limita las rutas de autenticación a 30 solicitudes por IP cada 15 minutos y una
corrida combinada agota el cupo con el alta de cuentas.

**Resultados reales:** `test:e2e:web` 2/2 aprobadas y `test:e2e:session` 5/5 aprobadas,
cada una con su propio backend. La corrida combinada **no** se declara estable por ese
límite del backend; queda documentado en `docs/pruebas-web.md`.

## 2026-11-30 — T09: sesión compartida en dos pestañas (E2E real)

Se habilitó el entorno E2E con el contenedor Docker `neurotalk-test-db`
(`postgres:18-alpine`, puerto 55432, base `neurotalk_test`). El backend de pruebas rechaza
cualquier base que no sea local con sufijo `_test`, así que no toca Supabase ni la base de
desarrollo. Las siete migraciones ya estaban aplicadas.

Se añadió `e2e/support.ts` (alta con consentimientos y limpieza de cuenta ficticia) y
`e2e/session.spec.ts` con cinco casos. Resultado real en Edge headless:

- Recarga simultánea en dos pestañas: ambas conservan la sesión (renovación serializada).
- Cierre de sesión en una pestaña: la otra recibe el aviso y vuelve al acceso sin mostrar
  el nombre del usuario.
- Enlace con `verify` y `reset`: no consume nada, limpia la URL y ofrece volver.
- Verificación con token inválido: mensaje neutral y URL limpia.
- Enlace público de recuperación con sesión activa: la pantalla pública tiene prioridad y
  la sesión sigue válida después.

También se ejecutaron los dos E2E previos de `e2e/web.spec.ts`, ambos aprobados. Total de
la corrida: **7 pruebas E2E aprobadas**. El backend E2E usa `SIMULATED`: sin cuota de
Gemini ni correos reales. Esto **no** prueba cookies entre Vercel y Render.

Se documentó en `README.md` cómo ejecutar los E2E con el contenedor sin versionar la
contraseña.

## 2026-11-30 — T24: borrados, navegación y textos veraces

Borrar una práctica desde el historial la retira de la lista y vuelve a consultar las
estadísticas; Inicio recarga sus datos tras el borrado. Se corrigieron los textos que
afirmaban por defecto que todo era simulado: Inicio describe que cada práctica indica su
origen, y «Progreso» pasó a «Actividad» en la barra, el título de pestaña y los textos,
porque las cifras son descriptivas y no un indicador de mejora.

Se actualizaron las aserciones obsoletas del guion E2E (resultado simulado, pestaña de
actividad y estados vacíos nuevos). El guion sigue **sin ejecutarse**: no hay base
`TEST_DATABASE_URL` local con sufijo `_test`.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 59
pruebas aprobadas y `npm run build:web` correcto.

## 2026-11-30 — T23: estadísticas calculadas por el servidor

La pestaña Progreso ya no descarga todas las prácticas ni agrega en el navegador: consulta
`GET /statistics` con proveedor explícito (Gemini por defecto, simuladas como opción
separada) y el periodo calculado en la zona del perfil. Muestra totales, los últimos días
con actividad que devuelve el servidor, categorías y dificultad con porcentajes sobre
`totals.practices`, y el escenario frecuente sin elegir ganador cuando hay empate. El
texto recuerda que las cifras son descriptivas y no una calificación.

`activity.ts` deja de alimentar la interfaz. Se conserva el archivo y sus pruebas hasta
decidir su eliminación, porque el plan prohíbe borrar código sin revisar referencias.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 59
pruebas aprobadas (3 nuevas) y `npm run build:web` correcto. No se consultaron
estadísticas reales ni se verificó el cambio de zona horaria en navegador.

## 2026-11-30 — T22: historial incremental con filtros

El historial dejó de descargar todas las páginas al abrir la pestaña. Ahora solicita la
primera página con filtros de proveedor y periodo, pagina con el cursor del servidor y
deduplica por identificador. Cada cambio de filtro reinicia la lista y las respuestas de
una consulta anterior se descartan. El periodo inicial se calcula en la zona horaria del
perfil (`periodFrom`). Las tarjetas indican «Con retroalimentación» a partir de
`hasFeedback`, sin solicitar el contenido de cada práctica.

La pestaña de progreso sigue usando la agregación en cliente hasta T23, cuando se
reemplazará por `/statistics`.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 56
pruebas aprobadas (3 nuevas) y `npm run build:web` correcto. No se cargó historial real
ni se probó el cambio de filtros en navegador.

## 2026-11-30 — T21: observaciones con evidencia textual

`FeedbackPanel` presenta la retroalimentación `READY`: resumen, fortalezas, aspectos por
practicar y recomendación. Cada observación incluye su cita literal entre comillas como
texto seleccionable, sin interpretar HTML ni convertir enlaces del modelo en acciones.
Indica si se usó respaldo y recuerda que no es una evaluación clínica ni una calificación.
No hay puntuaciones, niveles, comparaciones ni acciones para regenerar o editar.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm run build:web`
correcto. No se recibió feedback real de Gemini; no existen pruebas de componente para
esta vista.

## 2026-11-30 — T20: solicitud y estados de retroalimentación

El resultado dejó de mostrar un aviso genérico de «feedback futuro». Ahora presenta el
estado real de la práctica: solo se ofrece solicitar cuando el servidor indica que no
hay intento; la espera consulta `/result` y nunca repite el POST; un fallo ofrece
reintento explícito advirtiendo que puede consumir cuota; `NOT_AVAILABLE` e
`INSUFFICIENT` se explican sin observaciones inventadas. Se retiró la tarjeta de consejo
genérico que podía confundirse con retroalimentación real.

La solicitud y el cierre son independientes: pedir feedback no vuelve a cerrar la
práctica y la práctica cerrada no se altera si la generación falla.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 53
pruebas aprobadas (3 nuevas) y `npm run build:web` correcto. No se solicitó feedback a
Gemini ni se probó con una práctica real.

## 2026-11-30 — T19: proveedor, respaldo y bloqueo visibles

`src/features/practices/provider.ts` centraliza cómo se nombra el origen de una respuesta.
El chat, las tarjetas de práctica y el resultado muestran el proveedor declarado por el
servidor («Gemini», «Gemini con respaldo» o «Simulada») en lugar de «simulada» fijo. Cada
respuesta del personaje con `fallbackReason` indica el motivo («cuota agotada», «límite
de solicitudes», «tiempo de espera»…). Con `fallbackMode` se mantiene el aviso de que el
resto de la práctica usará el simulador, también después de recargar porque proviene del
servidor.

`BLOCKED` se explica sin insertar texto simulado y sin ofrecer eludir el bloqueo.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 50
pruebas aprobadas (3 nuevas) y `npm run build:web` correcto. No se observó una práctica
real con Gemini ni un respaldo real.

## 2026-11-30 — T18: chat con consultas acotadas y recuperación

El chat dejó de recargar cada cuatro segundos sin condición. Ahora usa
`useOperationPolling` cuando existe una operación pendiente o un cierre en curso, se
detiene al ocultar la pestaña y al desmontar, y al agotar las esperas muestra «La
respuesta sigue pendiente» con «Consultar estado», que solo vuelve a leer la operación.

Se mantiene la recuperación de operaciones pendientes al abrir la práctica y el envío
incierto con el mismo UUID y contenido. `BLOCKED` explica que el contenido fue bloqueado
y no se sustituyó por una respuesta simulada. La cabecera muestra el proveedor declarado
por el backend en lugar de afirmar siempre «simulada»; el origen por respuesta y el aviso
persistente de respaldo corresponden a T19.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 47
pruebas aprobadas y `npm run build:web` correcto. No se conversó con un backend real ni
se probó en navegador; la recuperación tras recarga conserva los límites documentados en
el plan (los envíos inciertos viven solo en memoria).

## 2026-11-30 — T17: motor de consultas acotadas

`src/hooks/polling.ts` implementa el ciclo de consultas aprobado: esperas de 1, 2, 3, 4
y 5 segundos, sin solapamiento, con resultado definitivo que detiene el ciclo y aviso
único al agotarse. La consulta manual solo lee: no reinicia esperas, no modifica el
estado del servidor ni declara un fallo. El temporizador es inyectable para probarlo sin
esperas reales.

`useOperationPolling` conecta el ciclo con React y lo detiene al desmontar o al cambiar
la condición de actividad, de modo que no quedan temporizadores activos. La integración
en el chat y en el resultado se hará en T18 y T20.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm test` con 47
pruebas aprobadas (4 nuevas). No se consultó ninguna operación real.

## 2026-11-30 — T16: creación de prácticas sin proveedor en el cliente

`createPracticeInput` centraliza la carga de creación: conserva el `clientRequestId`,
recorta el contexto, omite campos vacíos y **no** envía proveedor. Cambiar dificultad o
contexto invalida el intento anterior para no reutilizar una configuración distinta,
salvo cuando hay que reintentar una creación incierta.

La pantalla de configuración distingue el rechazo por consentimiento (con acceso al
perfil y conservando el UUID), el límite de cinco pendientes y el conflicto de
idempotencia. Se retiró el texto que afirmaba que el interlocutor era simulado; la
etiqueta de proveedor se mostrará según el backend en T19.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 43
pruebas aprobadas (2 nuevas) y `npm run build:web` correcto. No se creó ninguna práctica
contra un backend real.

## 2026-11-30 — T13: confirmación de correo desde el enlace

`VerifyScreen` atiende `?verify=`: confirma el token una sola vez al montar, con
transporte público y sin `Authorization`, y refresca el perfil cuando hay sesión para no
depender de un estado local. Distingue enlace inválido, usado o vencido (mensaje neutral)
de un error de red; en este último caso no repite la petición automáticamente, porque el
token es de un solo uso, y deja el reintento a una acción explícita del usuario.

`Root` resuelve verificación, restablecimiento y enlaces ambiguos antes de decidir entre
acceso y aplicación privada. La falta de verificación no bloquea ninguna otra pantalla.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm run build:web`
correcto. No se abrió un enlace real ni se consumió un token; esa comprobación requiere
correo real y queda pendiente (T29).

## 2026-11-30 — T15: confirmación de nueva contraseña y enlaces ambiguos

`ResetPasswordScreen` atiende `?reset=`: pide la nueva contraseña dos veces, aplica las
reglas de 12 caracteres y 72 bytes compartidas con el acceso, y al recibir 204 limpia la
sesión local, avisa a las demás pestañas y vuelve al acceso sin iniciar sesión. Un token
inválido, usado o vencido muestra un mensaje neutral y la opción de solicitar otro.

`ActionConflictScreen` cubre los enlaces con `verify` y `reset` simultáneos o repetidos:
no se consume ningún token y se explica por qué no se puede continuar. `Root` resuelve
estas rutas públicas antes de decidir entre acceso y aplicación privada.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 41
pruebas aprobadas (1 nueva de validación de contraseña) y `npm run build:web` correcto.
No se probó un enlace real ni el consumo de tokens en navegador.

## 2026-11-30 — T14: solicitud de recuperación de contraseña

El acceso incorpora el modo «¿Olvidaste tu contraseña?»: valida el correo en el cliente
y envía la solicitud. La respuesta visible es genérica y no afirma que la cuenta exista
ni que el correo se haya entregado; si el backend limita las solicitudes, se muestra su
mensaje seguro. No se añadió `localStorage` ni se guarda el correo solicitado.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm run build:web`
correcto. No se envió ningún correo real ni se probó el flujo en navegador.

## 2026-11-30 — T12: captura y limpieza de enlaces de correo

`src/navigation/actionLink.ts` interpreta `?verify=` y `?reset=` sin consumir nada:
rechaza enlaces con ambos parámetros o con uno repetido, ignora valores vacíos y
mantiene ruta y hash al limpiar la URL. `useActionLink` captura el enlace una sola vez
y lo retira de la barra de direcciones antes de mostrar la pantalla, de modo que el
token no queda en el hash, en `history.state` ni en almacenamiento.

El montaje en `Root` se hará junto con las pantallas de verificación (T13) y
restablecimiento (T15), para no introducir una pantalla provisional.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm test` con 40
pruebas aprobadas (4 nuevas). No se abrió un enlace real en navegador.

## 2026-11-30 — T11: perfil, verificación de correo y revocación de IA

El perfil muestra la zona horaria, el estado del correo y la vigencia del consentimiento
`AI_PROCESSING`. La solicitud de verificación es explícita y, como el backend responde
204 cuando la cuenta ya estaba verificada sin indicarlo en un cuerpo, la interfaz relee
el perfil para informar el estado real. La revocación pide confirmación, informa que solo
afecta a prácticas nuevas y no ofrece reactivación porque el backend no la implementa.

Se corrigió un defecto del transporte: una respuesta `202` sin cuerpo se interpretaba
como representación inválida. Ahora se acepta como operación aceptada y el `200` vacío
sigue rechazándose.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 36
pruebas aprobadas (1 nueva) y `npm run build:web` correcto. No se envió correo real ni
se probó la verificación de extremo a extremo.

## 2026-11-30 — T10: consentimientos explícitos en el registro

El formulario de registro muestra tres casillas desmarcadas con los textos aprobados
(`beta-1`): aviso de privacidad, procesamiento con IA —incluyendo que el contenido se
envía a Google y que puede contener errores— y declaración de mayoría de edad. Si falta
alguna, el error nombra exactamente cuáles; las tres viajan en `acceptances` al backend.
Se añadió la advertencia de datos ficticios y un componente de casilla accesible.

`npm run typecheck` sin errores, `npm test` con 35 pruebas aprobadas (1 nueva de
validación) y `npm run build:web` correcto. El guion E2E ahora marca las tres casillas,
pero **no se ejecutó**: el entorno no tiene `TEST_DATABASE_URL` local con sufijo `_test`
y el servidor E2E se niega a arrancar sin él. La comprobación en navegador sigue pendiente.

## 2026-11-30 — T08: restauración, avisos y limpieza de la sesión privada

`AuthProvider` ahora usa una generación de identidad: al iniciar o cerrar sesión se
descartan respuestas de una sesión anterior, incluido un `PATCH` de perfil que llegue
tarde. Al invalidarse la sesión se limpia la ruta privada, se desmonta la aplicación
privada y se muestra un aviso según el motivo: cierre desde otra pestaña, cuenta
eliminada, contraseña restablecida o sesión vencida. Una falla de red al restaurar ya
no se presenta como contraseña incorrecta ni como sesión revocada.

Se expone `refresh()` para volver a leer el perfil tras verificar el correo o revocar el
consentimiento, y `clearNotice()` para descartar avisos al cambiar de pantalla.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 34
pruebas aprobadas (2 nuevas) y `npm run build:web` correcto. No se probó el
comportamiento en dos pestañas reales; corresponde a T09.

## 2026-11-30 — T07: coordinación de sesión entre pestañas

Se añadió `src/lib/sessionCoordinator.ts`: renovación serializada con Web Locks y aviso
de fin de sesión con BroadcastChannel. Los mensajes solo contienen origen y motivo
(`logout`, `expired`, `deleted`, `reset`); no viajan tokens, cookies ni contenido.
Cada pestaña ignora sus propios avisos y no reenvía los ajenos.

La fachada conecta el coordinador a la renovación, avisa al cerrar sesión o eliminar la
cuenta y limpia el estado local cuando otra pestaña termina la sesión. Sin Web Locks el
coordinador expone `crossTab: false` y solo serializa dentro de la pestaña: no se afirma
la coordinación que no existe.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 32
pruebas aprobadas (5 nuevas) y `npm run build:web` correcto. La compatibilidad real de
Web Locks y BroadcastChannel en el navegador objetivo se verificará en T09.

## 2026-11-30 — T06: sesión extraída, renovación única e invalidación

Se creó `src/lib/session.ts` con la lógica de sesión independiente de módulos nativos:
access token solo en memoria, una renovación única, un solo reintento tras 401, descarte
de tokens de una sesión ya limpiada (epoch) y almacenamiento de refresh inyectable. La
fachada `src/lib/api.ts` conserva sus métodos y usa ese módulo.

Un 401 confirmado limpia la sesión y notifica; un fallo de red o un timeout no se
interpretan como revocación. Si la sesión se cierra mientras una renovación está en
curso, los tokens resultantes se descartan y no se reintenta con ellos.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores, `npm test` con 27
pruebas aprobadas (5 nuevas) y `npm run build:web` correcto (exportación en `dist`).
No se probaron cookies reales ni la coordinación entre pestañas, que corresponde a T07.

## 2026-11-30 — T03: textos de consentimiento aprobados

Se creó `docs/avisos-consentimiento.md` con los tres textos aprobados para el registro
(aviso de privacidad, procesamiento con IA y mayoría de edad), la advertencia de datos
ficticios y el alcance de la revocación, todos sobre la versión `beta-1` que registra el
backend. Se documentó que no existe reaceptación y lo que falta antes de la entrega
final: aviso de privacidad completo y condiciones del nivel gratuito de Gemini.

Actividad documental: no se modificó código, no se ejecutaron pruebas y no se enlazó
ningún documento legal inexistente.

## 2026-11-30 — T02: decisiones sobre espera agotada y enlaces conflictivos

El responsable aprobó que, al agotar las esperas, el cliente muestre que la respuesta
sigue pendiente y ofrezca «Consultar estado» sin declarar fallo ni iniciar otra
generación; el backend sigue siendo la única autoridad sobre `FAILED`. También aprobó
rechazar sin consumir tokens los enlaces con `verify` y `reset` simultáneos o con
parámetros repetidos, con mensaje neutral y limpieza de la URL.

Se actualizaron `spec.md`, `plan.md` y `tasks.md`. Actividad exclusivamente documental:
no se modificó código ni se ejecutaron pruebas.

## 2026-11-30 — T05: transporte público, cancelación y requestId

`src/lib/http.ts` acepta una señal de cancelación del consumidor y la distingue del
timeout y de un fallo de red (`REQUEST_CANCELLED`, `REQUEST_TIMEOUT`, `NETWORK_ERROR`).
El identificador de solicitud se toma de la cabecera `X-Request-Id` y, si faltara, del
cuerpo del error. La fachada añade solicitud de verificación (autenticada) y las
confirmaciones de correo y contraseña (públicas, sin `Authorization`).

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm test` con 22
pruebas aprobadas, 0 fallidas y 0 omitidas. Las pruebas usan transporte falso; no se
contactó al backend desplegado ni se enviaron correos.

## 2026-11-30 — T04: tipos y validación del contrato beta

Se alineó `src/lib/types.ts` con el contrato verificado: proveedor `SIMULATED`/`GEMINI`,
`providerModel`, `fallbackMode`, `hasFeedback`, origen (`provider`/`fallbackReason`) en
mensajes, `FeedbackStatus`, feedback con citas de evidencia, consentimientos, filtros de
historial y respuesta de estadísticas. Se eliminó `OPENAI` del tipo de proveedor.

Se añadió `src/lib/contracts.ts` con validaciones mínimas de DTO (práctica, mensaje,
respuesta de operación, feedback, resultado, perfil y estadísticas) que rechazan
representaciones inválidas sin rellenar datos inventados. `tests/contracts.test.ts`
cubre casos válidos e inválidos.

**Comprobaciones ejecutadas:** `npm run typecheck` sin errores y `npm test` con 20
pruebas aprobadas, 0 fallidas y 0 omitidas. No se probaron cookies, correo, Gemini ni
despliegue. Las validaciones aún no se conectan a la fachada HTTP (T05).

## 2026-11-30 — T01: contrato REST verificado en código local

Se documentó `specs/001-beta-web-integration/contract.md` a partir de la lectura del
código local de `neurotalk-api`: autenticación y consentimientos, prácticas, mensajes,
operaciones, resultado, feedback y estadísticas. Quedaron resueltas DA-01, DA-02 y
DA-03: el registro exige `acceptances`, no existe `GET /practices/:id/feedback` (se lee
por `/result`) y no hay ruta para reaceptar `AI_PROCESSING`.

Se registraron diferencias con el cliente actual: `provider` declara `OPENAI`, faltan
`providerModel`, `fallbackMode`, `hasFeedback`, `provider`/`fallbackReason` en mensajes
y el registro aún no envía aceptaciones. DA-04, DA-05 y DA-06 siguen pendientes de
decisión; T02 y T03 continúan bloqueadas.

Verificación de esta tarea: solo lectura de archivos. No se ejecutaron solicitudes,
pruebas, despliegues ni herramientas nativas; no se modificó el repositorio hermano.

## 2026-11-30 — Tareas SDD y commit individual obligatorio

Se creó `specs/001-beta-web-integration/tasks.md` con dependencias, RF, pruebas,
criterios de cierre y bloqueos. Por petición del responsable, cada tarea terminada
debe cerrarse con su propio commit, incluyendo pruebas/documentación y checkbox,
mediante staging selectivo que no incorpore cambios ajenos. No se autoriza push
ni despliegue por esta regla. Las tareas mayores deberán subdividirse antes de ejecutar.

Todas las tareas siguen pendientes. No se implementó código, no se ejecutaron
pruebas ni se creó ningún commit durante esta actividad documental.

## 2026-11-30 — Aprobación del plan técnico de la beta web

El responsable aprobó `specs/001-beta-web-integration/plan.md`. Se actualizó su
estado sin cerrar las dudas pendientes ni autorizar por ello implementación,
despliegues o pruebas contra producción. El siguiente artefacto del proceso es
`tasks.md`, con las dependencias y bloqueos explícitos. No se modificó código
ni se ejecutaron pruebas en esta actividad documental.

## 2026-11-30 — Spec aprobada y propuesta de plan técnico de la beta web

El responsable aprobó `specs/001-beta-web-integration/spec.md` y solicitó continuar
con el plan. Se registró la aprobación sin dar por resueltas sus seis dudas abiertas.
Se redactó `specs/001-beta-web-integration/plan.md` con diagnóstico del cliente,
módulos, contratos, decisiones/alternativas, sesión entre pestañas, consultas
acotadas, estrategia de pruebas y cobertura por RF.

La revisión de rutas locales del backend confirmó aceptaciones obligatorias,
revocación de consentimiento y POST/retry de feedback; las rutas revisadas no
incluyen GET de feedback ni reaceptación de IA. Estos hallazgos no certifican el
despliegue. Las propuestas sobre espera agotada, enlaces y avisos siguen sujetas
a clarificación/aprobación antes de implementar sus partes.

No se implementó código, no se ejecutaron pruebas ni se hicieron llamadas al
backend. No se modificó el repositorio hermano ni se iniciaron herramientas nativas.

## 2026-11-30 — Borrador de spec de integración web de la beta

Se redactó `specs/001-beta-web-integration/spec.md` antes del diseño técnico y la
implementación, corrigiendo el orden del trabajo solicitado. Contiene historias,
50 requisitos funcionales en EARS, requisitos no funcionales, casos límite,
fuera de alcance, criterios de cierre y dudas para clarificación. Sigue pendiente
de aprobación; el plan previo es únicamente una propuesta de proceso.

Se revisaron las siete specs de entrega del backend, la guía, el contrato REST y
el documento de sesión web. Gemini predeterminado, respaldo automático identificado,
bloqueo sin respaldo y feedback manual se tomaron de las decisiones documentadas.
Se registraron contradicciones del contrato y dudas sobre consulta de feedback,
reactivación del consentimiento, consultas agotadas, enlaces y textos de avisos.

No se modificó código ni se ejecutaron pruebas, llamadas a producción, despliegues
o herramientas Android. Esta entrada documenta redacción, no integración validada.

## 2026-11-30 — Plan de proceso SDD para la beta web

Se redactó `docs/plan-sdd-beta-web.md` tomando como referencia el flujo de
`mouredev/hello-sdd`: constitución, spec, clarificación, plan técnico, tareas,
implementación y validación por requisito. La propuesta está pendiente de aprobación;
no se ha redactado ni aprobado la spec ni iniciado la integración.

Se consultaron la guía y las evidencias del backend, la estructura del cliente,
sus comandos y la configuración E2E. La revisión del contrato completo y el
diagnóstico detallado siguen pendientes. No se ejecutaron pruebas ni llamadas al
backend, no se desplegó y no se iniciaron herramientas Android. Las modificaciones
de esta actividad son exclusivamente documentales.

## 2026-11-19 — Configuración documentada para Vercel

Se documentó el despliegue web con Vercel: `EXPO_PUBLIC_API_URL` debe apuntar a
`https://<backend>/api/v1` y el proyecto debe reconstruirse después de cambiar la
variable. Esta dirección se incorpora al JavaScript estático durante la exportación;
no puede apuntar a `localhost` o `127.0.0.1`, porque esos destinos serían las máquinas
de quienes visiten el sitio.

El backend debe autorizar el origen exacto de Vercel mediante `CLIENT_ORIGINS`, sin
barra final ni comodines. Se añadieron comprobaciones: revisar `/api/v1/health`,
inspeccionar la URL usada por las solicitudes en DevTools y distinguir red/CORS de
un fallo de PostgreSQL o autenticación.

Esta documentación no certifica que el despliegue Render/Vercel haya sido probado
desde Internet ni que las cookies de sesión entre dominios funcionen. El entorno
seguirá mostrando datos simulados y no se publicaron secretos ni credenciales.

## 2026-10-18 — Avance 2 exclusivamente web

Ángel pospuso desarrollo/pruebas móviles por el congelamiento del equipo con Android Studio. No se vuelve a iniciar emulador ni herramientas nativas; se conserva la base compartida para después. Esta decisión reemplaza el objetivo de continuar la revisión Android descrito más abajo.

Se pulió navegación web con hash, Atrás/Adelante, recarga y título de pestaña; consulta de escenarios desde URL; formularios con error por campo y validación consistente con Enter; transporte HTTP inyectable y mensajes seguros para conexión, timeout y respuesta inválida.

**Comprobaciones ejecutadas:** typecheck de ambos repositorios, 14 pruebas unitarias frontend y dos E2E web sobre PostgreSQL aislado aprobadas. Las E2E usan Edge headless con un solo worker, a 1366×900 y 390×844, y no ejecutan Android. Incluyen conversación, pausa/recarga/cierre, historial/borrado, formulario/teclado, recuperación de desconexión y comprobación de desbordamiento/compositor en web estrecha. Los servidores 8088/3018 y cuentas ficticias se administran solo durante la prueba; no se aplican migraciones ni se modifica `.env`.

Ver `avance-2-web.md` para arranque, criterios y guion de presentación. La publicación pública sigue bloqueada por las 15 alertas altas documentadas; la validación funcional no las resuelve.

## Revisión posterior — seguridad y Android

Expo actualizado a 58.0.14; TypeScript alineado con la recomendación SDK (~6.0.3) y override acotado xcode/uuid 11.1.1 con prueba de regresión. La auditoría disminuyó de 22 a 15 alertas (cero moderadas); las restantes no están resueltas ni se autoriza publicación. Detalles y fuentes en `seguridad-dependencias.md`. Esta entrada actualiza el estado de auditoría de las notas históricas siguientes.

Se inició un emulador Pixel_10a (Android 17/API 37) con Expo Go 58.0.4. Metro inicialmente escuchaba solo en ::1 y Expo Go intentaba IPv4; el arranque con `--dns-result-order=ipv4first` permite cargar la interfaz por adb reverse. El recorrido de autenticación/chat aún debe completarse y registrarse antes de afirmar que Android está validado.

## 2026-10-16 — Interfaz basada en Figma y conexión con backend

### Referencia

Archivo compartido por el responsable: `P7wjpTYJINhpmZRa1KscxP`, página raíz `0-1`. La descarga HTTP directa respondió 403, pero el archivo sí pudo revisarse visualmente en el navegador. No se editaron los mockups ni se importaron datos de su cuenta.

La implementación conserva fondo crema, superficies blancas, verde, tarjetas redondeadas, iconos de trazo y colores por categoría. Se añade una adaptación de escritorio con barra lateral; no se inserta una imagen de teléfono ni una barra de hora ficticia.

### Desarrollo

- App separada por features, navegación tipada, componentes, tema, hooks y contrato REST.
- Inicio con nombre y prácticas reales; biblioteca por categoría y buscador; detalle y contexto opcional.
- Configuración de dificultad y creación con UUID idempotente. Errores ambiguos conservan configuración/UUID para reintentar.
- Chat conectado: mensajes ordenados, carga de todas las páginas, envío de hasta 2,000 puntos Unicode, aviso desde 25, pausa/reanudación, cierre y recuperación de respuestas fallidas.
- Polling controlado, pausa al salir cuando es notificable e intento de pausa al cambiar visibilidad/AppState. Se mantiene el fallback de inactividad del servidor.
- Resultado con duración/conteos y aviso de feedback futuro. No se inventan fortalezas.
- Historial de prácticas finalizadas y actividad descriptiva: se cargan todas las páginas, se separa el proveedor simulado, se excluyen sesiones sin participación y se usa zona horaria del perfil.
- Borrado confirmado de prácticas/cuenta y edición de nombre. Una sesión expirada vuelve al acceso.
- Envios inciertos solo en memoria; se limpian al borrar su práctica o cerrar/eliminar sesión.
- README en cada carpeta propia de src y convenciones persistidas en AGENTS.md.

### Comprobaciones

- `npm run typecheck`: comprobación de tipos del cliente y tests.
- `npm test`: seis pruebas puras para vacíos, elegibilidad, semana/zona, empates/borrado, Unicode y limpieza de memoria de sesión.
- `npm run build:web`: exportación estática para el despliegue futuro, sin publicar nada.
- Navegador de escritorio con cuenta/conversación ficticias, API aislada en puerto 3014 sobre TEST_DATABASE_URL y web en 8084: registro, login, creación, envío/respuesta, pausa/reanudación, cierre y consulta de resultado comprobados. Los campos secretos reales de `.env` nunca se mostraron.
- La API normal para el usuario sigue configurada por EXPO_PUBLIC_API_URL o localhost:3000; no se reescribió `.env` para apuntarla a los puertos de revisión.
- También se comprobó en navegador: indicadores sobre la sesión terminada, historial, confirmación de borrado de esa práctica y estado vacío posterior; recuperación de sesión al recargar; eliminación confirmada de la cuenta ficticia al terminar la revisión.
- Evidencias de acceso/chat/progreso en `evidencias/`. Los números de esas capturas corresponden a la prueba prolongada, no a un conjunto de estadísticas inventadas.
- Imports de iconos limitados a rutas públicas individuales de Lucide: la exportación pasó de unos 2.8 MB a unos 578 KB de JavaScript sin incorporar su catálogo completo.

No confundir estas pruebas manuales de navegador con una suite E2E automatizada ni con ejecución nativa Android. Los seis tests puros no verifican por sí solos componentes React o almacenamiento SecureStore.

### Pendientes y límites

- Probar instalación y recorrido en Android compatible con SDK 58, teclado, lector de pantalla y tamaños pequeños reales.
- Navegación web por URL/deep links; actualmente la recarga vuelve a Inicio y las prácticas se retoman desde allí.
- Endpoint estadístico en backend si crece el historial: la agregación provisional carga todas las páginas en cliente y no es adecuada para historiales masivos.
- Verificación/reset de correo, textos/consentimientos definitivos y OpenAI solo al final con presupuesto aprobado.
- Cookies entre dominios Render/Vercel y despliegue todavía no probados.
- Auditoría Expo/Metro: 22 alertas (15 altas, siete moderadas), sin ocultarlas ni degradar el SDK a una versión mayor incompatible. Resolver/revisar correcciones antes de publicar.

Actualizar este registro con resultados realmente ejecutados y el README de la carpeta al completar cada funcionalidad.

## Manual de usuario para la revisión local

Se añadió `manual-usuario.md`: acceso, datos ficticios, recorrido de pantallas, resultados esperados, límites, recuperación, borrado con advertencias, lista de comprobación y anexo de arranque. Distingue el entorno habitual 8081/3000 de la revisión aislada 8084/3014 y no incluye credenciales reales. Las casillas de la guía son para que las complete quien la use, no evidencias de nuevas pruebas ejecutadas.
