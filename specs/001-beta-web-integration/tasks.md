# Tareas — Integración web de la beta final

**Fecha:** 30 de noviembre de 2026.  
**Base:** [spec aprobada](spec.md) y [plan aprobado](plan.md).  
**Estado:** tareas propuestas; ninguna ejecutada. Solo web.

## Reglas de ejecución y cierre

1. Ejecutar una tarea a la vez, respetando dependencias y dudas bloqueantes.
   Escribir/adaptar primero las pruebas cuando corresponda, después implementar.
2. Mantener cada tarea pequeña, idealmente de 20–30 minutos. Si resulta mayor,
   dividirla antes de implementarla, conservando RF, dependencias y criterio de cierre.
3. **Hacer un commit independiente por cada tarea terminada.** Una tarea sin su
   commit no está cerrada. No agrupar varias tareas en un único commit.
4. Antes del commit: ejecutar las verificaciones de la tarea, revisar el diff y
   registrar resultados reales y limitaciones en `docs/registro-desarrollo.md`.
   Actualizar los README de carpetas propias de `src` si cambia su responsabilidad.
5. Incluir en el commit los cambios de esa tarea, sus pruebas, documentación y su
   checkbox completado. Marcarlo solo cuando se cumpla «Hecho cuando»; si falla el
   commit, la tarea sigue pendiente de cierre aunque el checkbox local esté marcado.
6. Mensaje sugerido: `tipo(beta-web): Txx descripción en español`, por ejemplo
   `feat(beta-web): T10 añadir consentimientos explícitos`. Referenciar los RF en
   el cuerpo del commit cuando aplique.
7. Revisar `git status` y usar staging selectivo por archivo o fragmento. No usar
   `git add .` ni incluir trabajo previo o ajeno. Si un archivo tiene cambios
   mezclados que no pueden aislarse con seguridad, detenerse y aclararlo.
8. No versionar secretos, `.env`, tokens, conversaciones privadas, exportaciones ni
   resultados temporales de pruebas. No hacer push, despliegues, amend ni reescribir
   historial como parte del commit de tarea.
9. Los hashes se consultan en Git por el identificador Txx; no es necesario editar
   un commit para incluir su propio hash. Informar al responsable del commit y los
   resultados y **detenerse antes de la siguiente tarea**.
10. Tareas bloqueadas permanecen sin marcar ni commit de finalización. No inventar
    una resolución de DA-01–06 ni afirmar cobertura solo por crear un test.

**«Cierre común»** en las tareas significa cumplir todas estas reglas, incluido
**el commit individual**. Esta lista no implica que ya se haya autorizado ejecutar
implementación, llamadas a producción o cambios del repositorio hermano.

## A. Clarificación y contratos

- [x] **T01 — Confirmar contratos vigentes.**
  - Dependencias: ninguna. Resolver DA-01 y DA-02 mediante revisión de esquemas,
    serializadores y rutas locales, registrando la fuente y las diferencias con la guía.
  - RF: RF-01–05, RF-10–13, RF-20–24, RF-35–46.
  - Verificación: tabla de entradas/salidas y ruta de lectura de feedback; sin red real.
  - **Hecho cuando:** no se planifica un endpoint inexistente y las representaciones
    necesarias quedan documentadas; cierre común con commit `docs`.
  - **Cierre (30/11/2026):** `contract.md` documenta rutas, DTO, códigos y diferencias con
    el cliente; DA-01, DA-02 y DA-03 quedan resueltas con fuente en código local. No se
    ejecutaron solicitudes ni pruebas.

- [x] **T02 — Acordar consultas agotadas y enlaces conflictivos.**
  - Dependencias: T01. Requiere decisiones del responsable sobre DA-04 y DA-05.
  - RF: RF-14, RF-16–18, RF-24–25, RF-31–32, RF-36, RF-39.
  - Verificación: decisiones verificables trasladadas a spec/plan sin cambiar código.
  - **Hecho cuando:** se define la recuperación sin duplicar generación ni consumir
    tokens ambiguos; cierre común con commit `docs`. Bloqueada hasta decisión.
  - **Cierre (30/11/2026):** aprobadas «Consultar estado» sin declarar fallo y el rechazo
    neutral de enlaces con `verify` y `reset` simultáneos o parámetros repetidos.

- [x] **T03 — Acordar consentimiento revocado y avisos.**
  - Dependencias: T01. Requiere decisiones/textos del responsable para DA-03 y DA-06.
  - RF: RF-01–03, RF-10–12, RF-19.
  - Verificación: textos, versiones/enlaces y recorrido permitido tras revocar.
  - **Hecho cuando:** la spec no promete reactivación o selección de proveedor sin
    contrato y los avisos están aprobados; cierre común con commit `docs`.
  - **Cierre (30/11/2026):** `docs/avisos-consentimiento.md` fija los tres textos con
    versión `beta-1`, la advertencia de datos ficticios y el alcance de la revocación.
    El aviso completo y las condiciones de Gemini quedan como pendientes del responsable.

- [x] **T04 — Tipos y validación de contratos beta.**
  - Dependencias: T01.
  - RF: RF-05, RF-10, RF-22, RF-24–30, RF-35–46, RF-48.
  - Pruebas: DTO mínimos, estados válidos, listas, null y representación inválida.
  - **Hecho cuando:** tipos GEMINI/SIMULATED, feedback, consentimientos, filtros y
    estadísticas reflejan lo confirmado y typecheck pasa; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `types.ts` modela proveedor GEMINI/SIMULATED, respaldo,
    feedback, consentimientos, filtros y estadísticas; `contracts.ts` valida respuestas
    en la frontera. `npm run typecheck` sin errores y 20 pruebas aprobadas (6 nuevas).

- [x] **T05 — Transporte público/autorizado testeable.**
  - Dependencias: T04.
  - RF: RF-05, RF-08, RF-13–18, RF-48–49.
  - Pruebas: fetch inyectado, 204, timeout, cancelación, CSRF, ausencia de Bearer en
    confirmaciones públicas y requestId de cabecera/cuerpo.
  - **Hecho cuando:** la fachada conserva llamadas actuales y distingue errores de
    red/negocio sin exponer datos crudos; cierre común con commit `refactor`.
  - **Cierre (30/11/2026):** `http.ts` admite señal de cancelación y `requestId` del
    cuerpo; la fachada expone solicitud/confirmación de correo con transporte público.
    `npm run typecheck` sin errores y 22 pruebas aprobadas (2 nuevas).

## B. Sesión web

- [x] **T06 — Extraer sesión en memoria e invalidación.**
  - Dependencias: T05.
  - RF: RF-05–09, RF-17, RF-34.
  - Pruebas: single-flight, un solo replay, UUID/cuerpo estables, epoch y respuesta tardía.
  - **Hecho cuando:** un 401 confirmado limpia sesión y red/timeout no se interpreta
    como revocación; lógica testeable sin módulos nativos; cierre común con commit `refactor`.
  - **Cierre (30/11/2026):** `src/lib/session.ts` concentra access en memoria, renovación
    única, un solo reintento, epoch de sesión y almacenamiento inyectable. 5 pruebas
    nuevas; typecheck, 27 pruebas y exportación web correctos.

- [x] **T07 — Coordinar sesión entre pestañas.**
  - Dependencias: T06.
  - RF: RF-07–09, RF-17.
  - Pruebas: lock inyectado, renovaciones serializadas, invalidación y compatibilidad
    de Web Locks/BroadcastChannel en navegador objetivo.
  - **Hecho cuando:** el coordinador no persiste/difunde credenciales y no degrada
    silenciosamente a refresh concurrente si falta soporte; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `sessionCoordinator.ts` serializa con Web Locks, avisa con
    BroadcastChannel sin credenciales y expone `crossTab`. Sin Web Locks solo serializa
    dentro de la pestaña y no afirma coordinación. 5 pruebas nuevas; la compatibilidad
    real en navegador queda para T09.

- [x] **T08 — Integrar restauración y limpieza de vistas privadas.**
  - Dependencias: T07.
  - RF: RF-06, RF-08–10, RF-17, RF-34, RF-49.
  - Pruebas: restauración, perfil de otra identidad, logout/borrado y navegación anterior.
  - **Hecho cuando:** AuthProvider ignora respuestas obsoletas, desmonta datos privados
    al invalidar y permite refrescar el perfil; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** generación de identidad en `AuthProvider`, avisos por motivo
    de cierre remotamente notificado, limpieza de ruta privada y `refresh()` de perfil.
    La restauración fallida ya no se presenta como sesión vencida. 2 pruebas nuevas;
    34 aprobadas y exportación web correcta.

- [x] **T09 — Prueba web de sesión compartida.**
  - Dependencias: T08.
  - RF: RF-05–09, RF-17.
  - Pruebas: dos páginas del mismo contexto, cookie compartida, recarga, refresh y logout,
    con transporte controlado y sin credenciales en capturas/trazas.
  - **Hecho cuando:** se demuestra una renovación a la vez y limpieza entre pestañas;
    se indica que no prueba cookies Render/Vercel; cierre común con commit `test`.
  - **Cierre (30/11/2026):** `e2e/session.spec.ts` con 5 casos ejecutados contra el backend
    aislado: recarga simultánea en dos pestañas, cierre remoto con aviso, enlaces
    ambiguos, token inválido y enlace público con sesión activa. Todos aprobaron en Edge
    headless; demuestra Web Locks y BroadcastChannel en ese navegador. No prueba cookies
    entre Vercel y Render.

## C. Registro, perfil y correo

- [x] **T10 — Consentimientos explícitos en registro.**
  - Dependencias: T03, T05, T08.
  - RF: RF-01–04, RF-49.
  - Pruebas: casillas desmarcadas, aceptación parcial, teclado, payload real y alta sin login.
  - **Hecho cuando:** avisos aprobados visibles y tres aceptaciones enviadas según el
    formulario; contraseña sin trim/truncamiento; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** tres casillas desmarcadas con los textos `beta-1`, error que
    nombra las aceptaciones faltantes, advertencia de datos ficticios y envío de
    `acceptances` al backend. Validación cubierta con pruebas unitarias; la comprobación
    en navegador queda pendiente de la base E2E (ver T09/T25).

- [x] **T11 — Perfil, verificación y revocación.**
  - Dependencias: T03, T08.
  - RF: RF-10–13, RF-19, RF-47–49.
  - Pruebas: vigencia, confirmación de revocación, actualización de perfil, 202/204 y error.
  - **Hecho cuando:** se informa que revocar afecta solo prácticas nuevas y no se promete
    una acción sin contrato; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** el perfil muestra zona horaria, estado de correo y vigencia de
    IA; la revocación pide confirmación y relee el perfil; la solicitud de verificación
    distingue «ya estaba verificado» mediante el perfil, no por el código 202/204.
    Se corrigió que un 202 sin cuerpo se interpretaba como respuesta inválida.

- [x] **T12 — Capturar y limpiar enlaces de acción.**
  - Dependencias: T02, T05, T08.
  - RF: RF-14, RF-16–18.
  - Pruebas: verify/reset, ambos parámetros, sesión existente, limpieza URL y montaje repetido.
  - **Hecho cuando:** Root resuelve la acción pública sin guardar tokens en hash,
    history.state, logs o almacenamiento; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `actionLink.ts` interpreta y limpia `verify`/`reset` antes de
    cualquier pantalla, rechaza enlaces ambiguos y no toca la URL si no hay parámetros;
    `useActionLink` los captura una sola vez. El montaje en `Root` se completa junto a
    T13 (verificación) y T15 (restablecimiento) para no dejar una pantalla provisional.
    4 pruebas nuevas.

- [x] **T13 — Confirmación de correo.**
  - Dependencias: T12.
  - RF: RF-13–14, RF-18–19.
  - Pruebas: éxito, inválido/vencido/consumido genérico, sin Authorization y sin doble consumo.
  - **Hecho cuando:** se muestra resultado seguro y se refresca perfil cuando corresponda,
    sin bloquear práctica por falta de verificación; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `VerifyScreen` confirma una sola vez al montar con transporte
    público (sin Bearer), refresca el perfil si hay sesión, distingue enlace inválido de
    error de red y solo reintenta con acción explícita. La falta de verificación no
    bloquea ninguna otra pantalla.

- [x] **T14 — Solicitud de recuperación.**
  - Dependencias: T05, T08.
  - RF: RF-15, RF-18, RF-48–49.
  - Pruebas: correo válido/inválido, cuenta inexistente, 202 genérico y rate limit.
  - **Hecho cuando:** el flujo público no enumera cuentas ni afirma entrega real de
    correo por recibir 202; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** el acceso ofrece «¿Olvidaste tu contraseña?», valida el
    correo localmente y muestra un mensaje genérico que no confirma entrega ni
    existencia. Los errores del backend se muestran con su mensaje seguro.

- [x] **T15 — Confirmación de nueva contraseña.**
  - Dependencias: T12, T14.
  - RF: RF-04, RF-16–18.
  - Pruebas: confirmación de contraseña, 12 caracteres/72 bytes, token inválido y reset exitoso.
  - **Hecho cuando:** éxito limpia sesión/datos privados y vuelve al acceso sin login
    automático, sin persistir token/contraseña; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** pantalla pública desde `?reset=`, con confirmación de
    contraseña, reglas 12/72 compartidas con el acceso, mensaje neutral para enlace
    inválido y, al completar, limpieza de sesión y aviso a otras pestañas. `Root` maneja
    también los enlaces ambiguos sin consumir tokens.

## D. Prácticas y conversación

- [x] **T16 — Creación y límites con proveedor del servidor.**
  - Dependencias: T03, T04, T08.
  - RF: RF-12, RF-20–23.
  - Pruebas: UUID/carga estable, conflicto, cinco pendientes, consentimiento y sin selector.
  - **Hecho cuando:** crear/reintentar preserva identidad y no elude rechazos del servidor;
    catálogo/configuración conservan su comportamiento; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** la creación usa `createPracticeInput` (sin proveedor, contexto
    recortado, UUID estable) y cambia de configuración solo invalidando el intento previo.
    `AI_CONSENT_REQUIRED` explica el requisito y ofrece ir al perfil conservando el UUID;
    el límite de pendientes y el conflicto de idempotencia se muestran por separado.
    Se retiró el texto que afirmaba que el interlocutor era simulado. 2 pruebas nuevas.

- [x] **T17 — Motor de consultas acotadas.**
  - Dependencias: T02, T05, T06.
  - RF: RF-24–25, RF-31–32, RF-34, RF-36, RF-39.
  - Pruebas: reloj inyectado, espera aprobada, sin solapamiento, agotamiento, consulta
    manual y cancelación/invalidez al cambiar sesión/vista.
  - **Hecho cuando:** terminar un ciclo no cambia el estado del servidor ni inicia
    generación, y no quedan temporizadores activos al salir; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `polling.ts` implementa el ciclo con esperas 1/2/3/4/5 s,
    temporizador inyectable, sin solapamiento, aviso único al agotarse y consulta manual
    que solo lee. `useOperationPolling` lo conecta con React y limpia al desmontar.
    4 pruebas nuevas. La integración en el chat corresponde a T18.

- [x] **T18 — Recuperar chat y envíos inciertos.**
  - Dependencias: T16, T17.
  - RF: RF-21, RF-24–26, RF-30–34.
  - Pruebas: operación inicial, READY repetido, pérdida de respuesta HTTP, mensaje 30,
    pausa/cierre y REPLY_SUPERSEDED.
  - **Hecho cuando:** el chat usa consultas acotadas, ordena/deduplica y no reenvía con
    UUID nuevo un envío ambiguo; límite de recuperación tras recarga documentado;
    cierre común con commit `feat`.
  - **Cierre (30/11/2026):** el chat sustituye el intervalo permanente por
    `useOperationPolling` (solo con operación pendiente o cierre), se detiene al ocultar
    la pestaña y ofrece «Consultar estado» al agotar esperas sin declarar fallo. El envío
    ambiguo conserva UUID y contenido; `BLOCKED` y `REPLY_SUPERSEDED` tienen mensajes
    propios. Incluye la etiqueta del proveedor declarado de la práctica; el detalle por
    respuesta y el aviso persistente de respaldo quedan en T19.

- [x] **T19 — Proveedor, respaldo y bloqueo visibles.**
  - Dependencias: T18.
  - RF: RF-22, RF-27–30, RF-50.
  - Pruebas: GEMINI, simulación histórica, respaldo por mensaje, fallbackMode persistente
    y BLOCKED sin texto simulado.
  - **Hecho cuando:** chat/resultado/tarjetas distinguen proveedor declarado y origen
    efectivo también al recargar; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `provider.ts` centraliza las etiquetas y explicaciones. Chat,
    tarjetas y resultado muestran el proveedor declarado; cada respuesta con
    `fallbackReason` indica su motivo; `fallbackMode` mantiene el aviso de que el resto
    usará el simulador (también tras recargar, porque viene del servidor). 3 pruebas nuevas.

## E. Resultados, historial y actividad

- [x] **T20 — Solicitud y estados de feedback.**
  - Dependencias: T01, T04, T17, T19.
  - RF: RF-35–37, RF-39–40.
  - Pruebas: estados completos, 0/1/2/3 USER, simulada, POST manual único, lectura
    confirmada y retry explícito sin regenerar READY.
  - **Hecho cuando:** cierre y generación son independientes, no se usa POST para
    sondear y el fallo conserva la práctica; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** el resultado muestra el estado y solo solicita feedback con
    acción explícita; la espera usa consultas de `/result` (nunca el POST) y el fallo
    ofrece reintento. `NOT_AVAILABLE` e `INSUFFICIENT` se explican sin inventar
    observaciones. 3 pruebas nuevas. El detalle con citas queda en T21.

- [x] **T21 — Observaciones y citas de feedback.**
  - Dependencias: T20.
  - RF: RF-38, RF-40, RF-50; RNF-05.
  - Pruebas: resumen/listas/recomendación, citas literales, fallbackUsed y texto no ejecutable.
  - **Hecho cuando:** READY se presenta sin contenido ficticio, puntuaciones ni
    regeneración/edición, con evidencia y respaldo visibles; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** `FeedbackPanel` muestra resumen, fortalezas, aspectos y
    recomendación; cada observación presenta su cita literal como texto seleccionable, sin
    HTML ejecutable. Indica `fallbackUsed` y recuerda que no es evaluación clínica. Un
    READY no ofrece regenerar ni editar.

- [x] **T22 — Historial incremental y filtros.**
  - Dependencias: T04, T05, T08.
  - RF: RF-41–42, RF-44, RF-47.
  - Pruebas: cursor, deduplicación, cambio de filtros, rango inválido y respuesta tardía.
  - **Hecho cuando:** se cargan páginas bajo demanda sin descargar todo ni mezclar
    filtros; hasFeedback se muestra sin consultas por fila; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** el historial pagina con «Cargar más», deduplica por id y
    descarta respuestas de un filtro anterior. Filtra por proveedor y periodo calculado
    en la zona del perfil; las tarjetas indican si existe retroalimentación sin cargarla.
    3 pruebas nuevas del cálculo de periodo.

- [x] **T23 — Estadísticas autoritativas.**
  - Dependencias: T22.
  - RF: RF-43–46, RF-50.
  - Pruebas: GEMINI inicial/SIMULATED separado, zona/DST, totales, categorías,
    dificultad, vacío, empate múltiple y porcentajes sobre totals.practices.
  - **Hecho cuando:** actividad usa GET statistics y no agrega las páginas del historial;
    no presenta métricas como mejora; cierre común con commit `feat`.
  - **Cierre (30/11/2026):** la pestaña Progreso consume `/statistics` con proveedor
    explícito (Gemini por defecto) y periodo de la zona del perfil. Muestra totales,
    días con actividad, categorías y dificultad con porcentajes sobre
    `totals.practices`, y el escenario frecuente sin elegir ganador si hay empate.
    `activity.ts` deja de alimentar la interfaz. 3 pruebas nuevas.

- [x] **T24 — Invalidación por borrados y textos veraces.**
  - Dependencias: T11, T19, T21, T23.
  - RF: RF-09, RF-22–23, RF-34, RF-47–50.
  - Pruebas: borrar con consultas en curso, recientes/pendientes/actividad actualizados
    y revisión de etiquetas históricas «sin IA real»/«progreso».
  - **Hecho cuando:** no reaparecen datos borrados y ningún aviso fijo contradice el
    proveedor del servidor; no se elimina código histórico sin revisar referencias;
    cierre común con commit `fix`.
  - **Cierre (30/11/2026):** borrar una práctica la retira de la lista y recarga
    estadísticas; Inicio ya no afirma «sin IA real»; «Progreso» pasa a «Actividad» en
    navegación, título de pestaña y textos. Se actualizaron las aserciones obsoletas del
    guion E2E, que sigue sin poder ejecutarse por falta de base `_test`.

## F. Regresión, evidencia y cierre

- [x] **T25 — Aislar las suites web y actualizar regresión.**
  - Dependencias: T09, T10, T13–15, T18–24.
  - RF: RF-01–50; RNF-08–09.
  - Pruebas: separar UI con red controlada de integración; revisar guardias de
    TEST_DATABASE_URL y arranque del backend antes de iniciar E2E real local.
  - **Hecho cuando:** comandos y entornos están documentados, integración no puede
    operar sobre datos no aislados y ningún test consume Gemini/Brevo reales;
    cierre común con commit `test`. Dividir por suite si excede el tamaño objetivo.
  - **Cierre (30/11/2026):** `docs/pruebas-web.md` y `README.md` describen el entorno, el
    contenedor y los límites. Se verificaron las tres guardias del backend (sin variable,
    base sin `_test`, host remoto): todas impiden el arranque. `e2e/support.ts` unifica
    alta y limpieza; se añadieron `test:e2e:web` y `test:e2e:session` porque el límite de
    autenticación del backend hace fallar una corrida combinada. Ambas suites aprobaron
    por separado con el backend en `SIMULATED`.

- [x] **T26 — Recorrido de accesibilidad y web estrecha.**
  - Dependencias: T25.
  - RF: RF-01–50 según flujo; RNF-01–02, RNF-05–06.
  - Pruebas: 1366×900 y 390×844, teclado, foco, errores por campo, avisos sin depender
    solo del color, texto no confiable y ausencia de desbordamiento impeditivo.
  - **Hecho cuando:** cada comprobación tiene resultado registrado y los fallos se
    corrigen en tareas separadas si requieren más trabajo; cierre común con commit `test`.
  - **Cierre (30/11/2026):** `e2e/accessibility.spec.ts` (2 casos, ambos aprobados) verifica
    foco por Tab, errores con `aria-invalid`, casillas activables con Espacio y Enter,
    chat operable con teclado y ausencia de desbordamiento a 390 y 1366 px. **Defecto
    corregido:** React Native Web no activaba la casilla con Espacio; ahora se maneja el
    `keydown` web sin depender solo del color.

- [x] **T27 — Verificación automatizada y revisión de seguridad.**
  - Dependencias: T26.
  - RF: RF-01–50; RNF-03–04, RNF-07–09.
  - Pruebas: typecheck, unitarias, exportación web y suites E2E autorizadas/aisladas;
    revisar credenciales en almacenamiento/evidencias y estado actual de dependencias.
  - **Hecho cuando:** se registran comandos/resultados reales, sin ocultar fallos ni
    aplicar cambios masivos para silenciar auditoría; cierre común con commit `test`.
  - **Cierre (30/11/2026):** typecheck sin errores, 59 pruebas unitarias aprobadas,
    exportación web correcta y 9/9 E2E aprobadas (2 generales + 5 de sesión + 2 de
    accesibilidad), cada suite con su backend aislado. Sin secretos en archivos
    rastreados; `dist/` y `test-results/` no versionados. `npm audit`: 3 altas y 4
    moderadas, todas transitivas (zod, node-forge, minimatch, glob); se documentan sin
    forzar actualizaciones mayores.

- [x] **T28 — Cookies y sesión en el entorno objetivo.**
  - Dependencias: T27 y autorización explícita para cuenta ficticia/entorno real.
  - RF: RF-05–09; RNF-09.
  - Pruebas: navegador identificado, política de cookies, recarga, expiración y logout.
  - **Hecho cuando:** existe evidencia de navegador, no un recorrido con refresh de
    Android; si infraestructura bloquea el criterio, registrar el bloqueo sin marcar
    la tarea terminada; cierre común con commit `docs` solo al cumplirla.
  - **Cierre (30/11/2026):** tras corregir `NODE_ENV=production` en Render, la cookie pasa a
    `Path=/api/v1/auth; HttpOnly; Secure; SameSite=None`, el navegador la conserva y la
    sesión **se restaura al recargar** el sitio publicado. Verificado con
    `e2e/production.spec.ts` (2/2) en Edge headless contra Vercel y Render, con cuenta
    ficticia creada y eliminada. Sigue siendo un solo navegador: repetir en navegador
    normal si se desea cobertura adicional.

- [x] **T29 — Gemini y correo reales autorizados.**
  - Dependencias: T27 y autorización explícita para cuota, correos y limpieza ficticia.
  - RF: RF-13–19, RF-22, RF-24, RF-35–40; RNF-09.
  - Pruebas: práctica Gemini, feedback con tres USER y enlaces desde correo recibido;
    registrar entorno/versión sin guardar conversaciones, credenciales o tokens.
  - **Hecho cuando:** se distingue turno real, feedback y entrega/confirmación de
    correo; cuentas de prueba limpiadas según autorización; cierre común con commit `docs`.
    Si solo se permite una parte, dividir la tarea, no certificar el resto.
  - **Estado (30/11/2026): cerrada.** Gemini real verificado en producción (tres turnos
    `READY`, feedback `READY`, estadísticas correctas). Tras autorizar la IP en Brevo, el
    correo de recuperación llegó y el cambio de contraseña se aplicó (la anterior devuelve
    401). El correo de **verificación** también se confirmó desde el navegador y el servidor
    mostró `emailVerifiedAt: true`. La cuenta ficticia se eliminó (204) y el acceso
    posterior respondió 401.


- [x] **T30 — Veredicto requisito por requisito y documentación final.**
  - Dependencias: T27–29 y cierre de todas las dudas aplicables.
  - RF: RF-01–50; RNF-01–09 y criterios de finalización de la spec.
  - Verificación: matriz de cada RF/RNF con prueba/evidencia y resultado, README/manual
    coherentes, commits de tareas disponibles y riesgos residuales explícitos.
  - **Hecho cuando:** se emite un veredicto sustentado sin pendientes obligatorios,
    sin afirmar prueba Android ni despliegue por exportar web; cierre común con commit `docs`.
  - **Cierre (30/11/2026):** `validacion.md` recorre los 50 RF y 9 RNF con evidencia y
    resultado. Veredicto: **cumplida con observaciones**; 12 RF quedan parciales por estados
    no provocables en el entorno, cobertura de un solo navegador, sin pruebas Android y
    auditoría con alertas transitivas. Se documenta qué cerraría cada hueco.

## Estado de las autorizaciones

- Spec y plan: aprobados.
- Commit por tarea terminada: exigido por el responsable.
- Implementación: no iniciada por este documento.
- Producción, correos/cuota reales, push y despliegue: requieren autorización aparte.
- Android/emuladores/herramientas nativas: fuera de alcance.
