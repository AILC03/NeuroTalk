# Plan técnico — Integración web de la beta final

**Fecha:** 30 de noviembre de 2026.  
**Spec:** [spec.md](spec.md), aprobada por el responsable en esta fecha.  
**Estado del plan:** aprobado por el responsable el 30 de noviembre de 2026;
no se ha implementado ni probado. Las dudas abiertas no se consideran resueltas
por esta aprobación y bloquean las partes afectadas.  
**Alcance:** exclusivamente web; sin cambios del backend, infraestructura o despliegue.

## 1. Enfoque

Mantener Expo, React Native Web, TypeScript y la organización por funcionalidades.
Ampliar los contratos y flujos existentes, extraer solo la lógica que necesita
pruebas aisladas y conservar la navegación por hash. No incorporar un framework de
rutas, gestor de estado global ni biblioteca de gráficas para esta integración.

El orden será contratos → sesión → cuenta/correo → conversación → feedback →
historial/actividad → regresión y evidencia. Cada cambio se convertirá después en
una tarea con RF, pruebas y condición de cierre; este documento no es `tasks.md`.

## 2. Diagnóstico del código actual

| Área | Estado observado | Cambio previsto |
| --- | --- | --- |
| `src/lib/types.ts` | Proveedor SIMULATED/OPENAI; feedback tipado como null | GEMINI/SIMULATED, origen de respuestas, consentimientos, feedback y estadísticas. |
| `src/lib/api.ts` | Access en memoria; promesa de renovación solo por pestaña | Contratos beta, cliente inyectable y coordinación entre pestañas. |
| `src/lib/http.ts` | Timeout, errores seguros, cookies, CSRF y 204 | Conservar; propagar cancelación y requestId con alternativa en cuerpo. |
| `AuthProvider.tsx` | Restauración y aviso de expiración | Recarga de perfil, invalidación de sesión y protección contra resultados tardíos. |
| `AuthScreen.tsx` | Registro sin aceptaciones ni recuperación | Casillas reales y flujos de recuperación. |
| `App.tsx` | Solo acceso privado o formulario según sesión | Resolver acciones de correo antes de exigir autenticación. |
| `ChatScreen.tsx` | Etiqueta fija simulada y recarga cada 4 s incluso ACTIVE sin operación pendiente | Origen por respuesta y consultas acotadas, sin solapamientos. |
| `ResultScreen.tsx` | Resultado básico con aviso de feedback futuro | Solicitud manual, consulta de estado y citas. |
| `ProgressScreen.tsx` | Descarga todas las páginas y agrega con `activity.ts` | Historial incremental y estadísticas del servidor. |
| Inicio/perfil/tarjetas | Textos históricos de simulación | Sustituir mensajes absolutos por información del backend. |
| Pruebas | Node/tsx y Playwright con Edge, un worker | Ampliar sin usar proveedores reales; conservar regresiones útiles. |

No se toma la documentación histórica de pruebas como un resultado actual.

## 3. Contrato: hallazgos y puertas de clarificación

Se consultaron en modo lectura las rutas locales del backend. Esto describe el
código presente, **no prueba que coincida con cada despliegue**.

| Duda | Hallazgo / propuesta | Condición antes de implementar |
| --- | --- | --- |
| DA-01 | `src/auth/routes.ts` exige las tres aceptaciones; `api.md` tiene párrafos antiguos. | Contrastar también esquemas/serializadores de prácticas, feedback y estadísticas; anotar campos exactos. No modificar el backend. |
| DA-02 | `src/feedback/routes.ts` solo registra POST y retry; no contiene el GET sugerido en la guía. | Usar lectura de resultado/detalle tras comprobar sus serializadores. No añadir un GET inventado ni usar POST como consulta. |
| DA-03 | Las rutas de auth revisadas permiten revocar, pero no reaceptar IA. | No mostrar «activar IA» ni selector de simulador. Mantener el aviso y acceso al perfil; cualquier nueva acción exige decisión/contrato. |
| DA-04 | Cinco consultas cortas no cubren el timeout de Gemini de 120 s. | Proponer cinco consultas con espera 1/2/3/4/5 s y después «Consultar estado», sin declarar FAILED ni reenviar generación. Requiere aprobación para respuesta y feedback. |
| DA-05 | No se define precedencia entre tokens ni sesión de otra cuenta. | Proponer no consumir ninguno si llegan ambos; limpiar URL y pedir un enlace individual. Para token único, mostrar acción pública neutral, sin afirmar la identidad de la cuenta destinataria. Requiere aprobación. |
| DA-06 | No hay textos/enlaces de avisos aprobados en esta revisión. | El responsable proporciona o aprueba versión y contenido antes de cerrar el registro. No fabricar aprobación legal. |

Las propuestas de esta tabla no cierran las dudas automáticamente. Se puede
planificar el resto; una tarea dependiente no se marcará lista sin su resolución.
La constitución no se ha creado: el plan respeta `AGENTS.md` y no lo sustituye.

## 4. Módulos y responsabilidades

Todos los archivos nuevos de esta sección son propuestas, no archivos existentes.

| Ubicación | Responsabilidad | Cobertura |
| --- | --- | --- |
| `src/lib/types.ts` | DTO y uniones de estados beta contrastados con backend. | RF-01–50, transversal |
| `src/lib/http.ts` | Transporte, timeout/cancelación, errores y requestId; sin renovación automática propia. | RF-05, RF-08, RF-48–49 |
| `src/lib/api.ts` | Fachada conservando llamadas actuales; separar públicas y autorizadas. | RF-01–49 |
| `src/lib/session.ts` (nuevo) | Access en memoria, epoch de sesión, renovación y limpieza; dependencias inyectables. | RF-05–09, RF-17, RF-34 |
| `src/lib/sessionCoordinator.ts` (nuevo) | Exclusión mutua web y eventos entre pestañas sin persistir credenciales. | RF-07–09, RF-17 |
| `src/lib/pending.ts` | Envíos inciertos por práctica y sesión, solo en memoria. | RF-21, RF-24–26, RF-34 |
| `src/hooks/useRemote.ts` | Generación de consulta, invalidación y cancelación opcional. | RF-08–09, RF-34, RF-42, RF-49 |
| `src/hooks/useOperationPolling.ts` (nuevo) | Ciclos acotados por operación, consulta manual y limpieza al salir. | RF-24–25, RF-31–32, RF-36, RF-39 |
| `src/features/auth/` | Registro, perfil de sesión y pantallas públicas de verificación/recuperación. | RF-01–19 |
| `src/navigation/actionLink.ts` (nuevo), `App.tsx` | Captura y limpieza de tokens; acción pública independiente del hash privado. | RF-14, RF-16–18 |
| `src/features/profile/ProfileScreen.tsx` | Consentimientos, verificación, zona y borrado confirmados. | RF-09–13, RF-19, RF-47 |
| `src/features/scenarios/ConfigureScreen.tsx` | Mantener UUID/configuración y gestionar rechazo por consentimiento/límite. | RF-12, RF-20–23 |
| `src/features/practices/` | Chat, tarjetas, proveedor, respaldo y feedback de resultado. | RF-22–40, RF-47 |
| `src/features/progress/` | Filtros, historial por cursor y presentación de estadísticas. | RF-41–47 |
| Inicio, shell y componentes UI | Mensajes veraces, etiquetas, estados accesibles y errores seguros. | RF-22–23, RF-48–50; RNF-01–06 |

No abrir carpetas nuevas de código innecesarias. Si alguna responsabilidad exige
una carpeta propia, incluir su README. Actualizar los README existentes al cambiar
responsabilidades y el registro de desarrollo al ejecutar tareas/pruebas.

## 5. Tipos y flujo de datos

### Contratos a representar

- `ConversationProvider`: GEMINI o SIMULATED. Retirar OPENAI de esta unión, sin
  añadir adaptadores ni llamadas a proveedores externos.
- `User` y `UserConsent`: vigencia, tipo, versión y fechas tal como las entregue
  el backend. `RegistrationAcceptances`: tres booleanos tomados del formulario.
- `Practice`: proveedor declarado, modelo si se expone, fallbackMode y estado de
  feedback; disponibilidad de feedback en elementos de historial.
- `Message`/`Reply`: origen y motivo de respaldo, nullable según el contrato.
  No asumir que `latestReply` parcial contiene todos los campos de una operación.
- `FeedbackStatus`: NOT_REQUESTED, NOT_AVAILABLE, PENDING, PROCESSING, READY,
  FAILED e INSUFFICIENT. DTO del resultado con texto/evidence por observación,
  suggestion, fallbackUsed y metadatos realmente expuestos.
- `Statistics`: periodo resuelto, zona, elegibilidad, totales, actividad,
  distribuciones, escenario frecuente y empate según la representación real.
- Filtros tipados de historial, sin combinar `scope` con `status`; no enviar claves
  vacías, desconocidas ni `undefined` convertido en texto.

Las respuestas de fetch son datos no confiables. Validar las estructuras mínimas
en la frontera (estados, listas y campos necesarios); ante representación inválida,
mostrar error seguro, no rellenar un éxito con datos inventados. Usar funciones
pequeñas y pruebas, sin añadir una dependencia de validación por defecto.

### Endpoints previstos

Conservar los endpoints existentes. Añadir al cliente aceptaciones de registro,
revocación de AI_PROCESSING, solicitud/confirmación de correo y contraseña, solicitud
y retry de feedback, filtros de historial y GET de estadísticas. Para leer feedback
usar GET de resultado/detalle confirmado; **no planificar GET de feedback inexistente**.

Las confirmaciones de correo/contraseña usan el transporte público sin Bearer.
Las solicitudes protegidas conservan autorización; verificación/request requiere sesión.
Una respuesta 204 no se parsea como JSON ni se confunde con representación faltante.

## 6. Sesión, concurrencia e idempotencia

1. Separar una fábrica de cliente testeable de la instancia consumida por pantallas;
   inyectar fetch, coordinador y reloj cuando las pruebas lo necesiten. No importar
   módulos nativos en las pruebas de lógica de sesión.
2. Mantener access únicamente en memoria; el refresh web no se lee, no se envía en
   cuerpo y no se difunde entre pestañas. Conservar `credentials: include` y CSRF.
3. Reutilizar la promesa de renovación en una pestaña y usar Web Locks para exclusión
   entre pestañas del mismo origen. Cada pestaña que necesite access entra al lock,
   usa la cookie vigente y obtiene su propio access; no reutiliza una cookie capturada
   ni supone que el access de otra pestaña existe en su memoria.
4. BroadcastChannel notificará solo invalidación/logout/borrado/reset, sin tokens ni
   conversaciones. No mantener locks de exclusión usando localStorage.
5. Coordinar también login/logout/borrado en lo que afecte a la cookie compartida.
   Un contador de generación de sesión impedirá guardar tokens/resultados de una
   petición anterior a la limpieza. La limpieza se aplica antes de aceptar otra identidad.
6. Tras un 401 protegido, renovar y repetir una sola vez con igual cuerpo y UUID.
   Un segundo 401 confirmado limpia la sesión; red/timeout conserva un estado recuperable.
7. Al cerrar/eliminar/resetear, desmontar la aplicación privada y limpiar pendientes.
   Los fallos de logout no se mostrarán como revocación confirmada.

**Compatibilidad pendiente de verificación:** Web Locks requiere un contexto seguro
compatible. Probar disponibilidad en Edge/Chromium objetivo. No degradar en silencio
a renovaciones concurrentes si falta la API: definir soporte o alternativa coordinada
antes de afirmar RF-07 para otro navegador. Las pestañas de orígenes diferentes no
comparten este mecanismo; no prometer coordinación fuera del origen del cliente.

**Límite existente:** `uncertainSends` solo vive en memoria; una recarga completa
puede perder un UUID cuyo envío aún no fue confirmado. Al recargar se recuperan
prácticas/mensajes/operaciones persistidos por el servidor y no se reenvía texto con
un UUID nuevo. Si se exige reenvío tras recarga de un UUID perdido, habrá que aclarar
un mecanismo compatible con la política de no persistir conversaciones.

## 7. Enlaces y formularios

- Resolver `verify`/`reset` antes del selector privado de `Root`, incluso con sesión
  existente; mantener hash privado separado y no poner tokens en rutas serializadas.
- Capturar token en memoria y limpiar query mediante replaceState sin guardarlo en
  history.state, almacenamiento, errores ni logs. La limpieza no cancela el flujo
  activo; si se recarga después, informar que debe reabrirse el enlace original.
- Evitar consumo doble por montajes/reintentos de efectos: la acción de confirmación
  tendrá control de envío único; no reintentar automáticamente un token de un solo uso.
- Solicitud de recuperación: respuesta genérica; confirmación: contraseña y repetición,
  validación compartida sin trim y limpieza de campos sensibles al completar/salir.
- Casillas accesibles sin marcar; asociar errores por campo y foco; textos/enlaces
  finales sujetos a DA-06. No confundir login con política de longitud de nueva contraseña.
- Refrescar `me` tras verificar/revocar cuando corresponda; una respuesta antigua
  nunca sobrescribirá una identidad nueva.

## 8. Conversación y consultas de estado

Sustituir el intervalo permanente de ChatScreen por un ciclo sin solapamiento,
identificado por sesión, práctica y operación. Una consulta termina antes de
programar la siguiente. Activarlo solo con operación PENDING/PROCESSING o cierre
CLOSING; no descargar todo el historial cada cuatro segundos en ACTIVE sin pendientes.

Al llegar READY, reconciliar mensajes por id/secuencia y recargar el estado
autoritativo. Tras error de red no lanzar otra generación. Mantener la operación y
ofrecer recuperación. Para cierre, consultar detalle hasta COMPLETED dentro de un
ciclo acotado. Pausar no descarta una respuesta válida ya solicitada.

La política exacta tras agotar consultas depende de DA-04. La consulta manual
propuesta solo vuelve a leer; no cambia UUID, no llama retry ni POST de mensajes.
Aplicar el mismo principio al feedback pendiente.

Mostrar proveedor declarado de práctica, aviso por mensaje de respaldo y aviso
persistente de fallbackMode como conceptos distintos. BLOCKED y SUPERSEDED tienen
mensajes/acciones propios. Conservar límites Unicode, contador, pausa y finalización.

## 9. Feedback

El resultado carga métricas y feedback existente. El botón de solicitud aparece
solo cuando tenga sentido según estado y elegibilidad; el servidor sigue decidiendo.
Solicitar no equivale a terminar de generar. PENDING/PROCESSING muestran espera;
READY muestra observaciones y citas; FAILED ofrece retry explícito; INSUFFICIENT y
NOT_AVAILABLE muestran explicación sin resultados ilustrativos.

No usar el POST de solicitud para sondear. Recuperar lectura mediante resultado
confirmado en DA-02. No regenerar READY; mostrar `fallbackUsed` sin reclasificar la
práctica. Una eliminación invalida cualquier consulta/respuesta tardía asociada.

## 10. Historial y estadísticas

- Separar la carga paginada de historial de la carga agregada de estadísticas.
  Historial: primera página y «Cargar más», cursor opaco, deduplicación por id.
- Clave de consulta: sesión + proveedor + fechas + escenario/dificultad cuando aplique.
  Al cambiar filtros, vaciar cursor y rechazar resultados de la clave anterior.
- Mostrar fechas de inicio inclusiva y fin exclusiva con etiquetas claras; no calcular
  límites en la zona del navegador ni convertir una fecha local del perfil por suposición.
- Estadísticas: GET con proveedor explícito; usar totals y periodo del servidor.
  No reconstruir totales desde las páginas visibles ni mezclar respaldos con otro proveedor.
- Presentar distribuciones de categoría/dificultad y días que devuelve el servidor;
  no convertir los días ausentes en evidencia de inactividad adicional. Si se rellena
  una gráfica para presentación, distinguirlo de datos calculados por el servidor.
- Usar «Actividad» en textos visibles en lugar de supuesta mejora; conservar ids de
  ruta `progress` para no romper enlaces existentes.
- Dejar de usar `activity.ts` como fuente de métricas beta. No eliminarlo ni borrar
  sus pruebas sin comprobar referencias y conservar la cobertura de reglas aplicables.
- Tras borrado confirmado, invalidar historial, recientes, pendientes y estadísticas
  de la vista que se vuelva a abrir; no se necesita un caché global nuevo.

## 11. Decisiones y alternativas descartadas

| Decisión | Alternativa descartada / razón |
| --- | --- |
| Mantener stack y hash actuales | Migrar router/estado añade alcance y regresiones sin requisito. |
| Web Locks + eventos sin secretos | localStorage para locks/tokens y renovación por pestaña no garantizan el contrato. |
| Cliente inyectable y lógica pura | Probar importando dependencias nativas dificulta aislamiento y control de red. |
| Consulta de estado acotada | Intervalos permanentes o POST repetidos generan carga/consumo y fallos ambiguos. |
| Agregación en servidor | Descargar todas las prácticas duplica reglas y no escala. |
| Sin selector Gemini/simulador | La selección pertenece al servidor; un selector inventaría un contrato. |
| Citas como texto | HTML/markdown ejecutable no es necesario y amplía superficie de riesgo. |
| Validación de DTO pequeña | Incorporar librería o generar SDK sin contrato estable no aporta ventaja inmediata. |

## 12. Estrategia de pruebas y trazabilidad

Mantener `tsx --test tests/*.test.ts`; extraer lógica pura para evitar necesitar
un renderer de componentes nuevo. Usar Playwright para comportamiento visible.

| Grupo / archivos propuestos | Comprobaciones | Requisitos |
| --- | --- | --- |
| `tests/auth.test.ts`, `tests/web.test.ts` | Aceptaciones, validación y Unicode, transporte público/autorizado y 204 | RF-01–05, RF-13–19 |
| `tests/session.test.ts` | Single-flight, lock, un solo replay, red frente a 401, epoch e invalidación | RF-06–09, RF-17, RF-34 |
| `tests/action-link.test.ts` | Captura/limpieza sin persistencia, conflicto de parámetros, montaje repetido | RF-14, RF-16–18 |
| `tests/practices.test.ts` | UUID estables, creación, proveedor, respaldos, estados y envío incierto | RF-20–34 |
| `tests/polling.test.ts` | Reloj inyectado, límite, no solapamiento, consulta manual, cancelación | RF-24–25, RF-31–32, RF-36, RF-39 |
| `tests/feedback.test.ts` | Todos los estados, citas, elegibilidad, retry explícito y READY inmutable | RF-35–40 |
| `tests/statistics.test.ts` | Filtros/fechas, cursor, vacío, empate, porcentajes y proveedor | RF-41–47 |
| `e2e/beta.spec.ts` | Flujo visible con respuestas controladas: registro, cuenta/correo, respaldo, feedback, filtros y borrados | RF-01–50; RNF-01–09 según comprobación |
| `e2e/session.spec.ts` | Dos páginas del mismo contexto, cookie compartida, recarga, refresh concurrente y logout | RF-05–09, RF-17 |
| `e2e/web.spec.ts` | Actualizar recorrido contra backend local aislado; no depender del guion anterior para afirmar Gemini | RF-20–23, RF-32–33, RF-47–49 |

Todos los RF aparecen en la matriz por grupos; al implementar, registrar el caso
concreto y resultado para cada identificador, no atribuir cobertura por el nombre
de un archivo. RF-10–12 se verifican específicamente en perfil y rechazo de creación;
RF-48–50 se comprueban transversalmente en mensajes, bloqueo de dobles acciones y
ausencia de puntuaciones/afirmaciones falsas. RNF-02 exige además recorrido de teclado
y revisión de foco; RNF-03/05 exige revisar almacenamiento, evidencias y texto no confiable.

### Separación de entornos

1. **Unitarias:** fetch, reloj, locks y canal inyectados; sin red real.
2. **E2E UI con red controlada:** fixtures para todos los estados de Gemini/Brevo;
   configuración separada del servidor real para no iniciar PostgreSQL innecesariamente.
   Registrar claramente que una respuesta GEMINI de fixture no prueba el proveedor real.
3. **E2E integración local:** revisar primero `test:web-server` del repositorio hermano
   y su guardia de TEST_DATABASE_URL. Un worker, Edge headless, datos ficticios y
   limpieza solo de cuentas de prueba. No arrancar si falta aislamiento comprobado;
   no modificar `.env`, migrar ni borrar datos para desbloquearlo sin autorización.
4. **Navegador/producción:** cookies entre dominios, sesión tras recarga/expiración,
   turno Gemini y correo real requieren autorización de uso de cuentas/cuota/correos.
   No quedan probados con fixtures ni requests que transporten refresh como Android.

Los scripts/configuración que separen UI e integración se concretarán en tareas,
manteniendo un comando documentado para cada suite. Las capturas usarán solo datos
ficticios, URL sin tokens, trazas/video desactivados y sin credenciales visibles.

## 13. Secuencia de ejecución propuesta

1. Registrar decisiones sobre DA-01–06 y comprobar contratos/aislamiento de pruebas.
2. Tipos beta y fábrica de API/HTTP; pruebas de contratos y errores.
3. Sesión coordinada, invalidación y restauración; pruebas con dos pestañas.
4. Consentimientos, perfil, formularios y enlaces públicos; pruebas de tokens.
5. Origen de mensajes, consultas acotadas y recuperación de conversación.
6. Feedback manual y lectura de resultados; pruebas de elegibilidad/estados.
7. Historial incremental, estadísticas y corrección de textos de simulación/progreso.
8. Regresión, accesibilidad, seguridad documental y recorrido web controlado.
9. Comprobaciones reales autorizadas, registro de pendientes y veredicto RF por RF.

Convertir esta secuencia en tareas pequeñas con dependencias y «Hecho cuando» tras
revisar el plan. No empezar automáticamente el siguiente paso ni escribir código
como parte de la aprobación documental.

## 14. Validación, riesgos y cierre

Comandos de aceptación del cliente:

```powershell
npm run typecheck
npm test
npm run build:web
# Solo después de verificar aislamiento y configuración:
npm run test:e2e
```

| Riesgo | Control / límite |
| --- | --- |
| Cookie bloqueada Vercel/Render | Registrar navegador/política; no persistir refresh para evitar el bloqueo. Dominio/proxy requiere autorización aparte. |
| API de coordinación no disponible | Probar compatibilidad; no afirmar RF-07 con fallback por pestaña. |
| Contrato local distinto del despliegue | Comparar versión y evidencia autorizada, sin cambiar backend. |
| Timeout HTTP de 30 s frente al modelo de 120 s | Preservar operación/UUID y consultar estado; no aumentar todo el timeout ni regenerar por defecto. |
| Recarga con envío incierto solo en memoria | Recuperar desde servidor y no reenviar con identidad nueva; documentar el límite. |
| Consumo Gemini/Brevo | Dobles en automatización; uso real solo autorizado. |
| Alertas de dependencias históricas | Revisar estado actual antes de proponer publicación, sin actualizaciones masivas ni degradaciones forzadas. |
| Pérdida de trabajo previo | Cambios acotados; no reset, borrados amplios ni sobrescritura de modificaciones ajenas. |

Actualizar `docs/registro-desarrollo.md` y documentación de módulos con resultados
reales. No declarar cumplido el total de la spec mientras existan criterios obligatorios
bloqueados. Este plan no autoriza publicación, pruebas Android, cambios de infraestructura
ni creación/borrado de cuentas en producción.
