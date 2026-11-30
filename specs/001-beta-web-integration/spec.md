# Spec 001 — Integración web de la beta final

**Proyecto:** NeuroTalk App.  
**Fecha:** 30 de noviembre de 2026.  
**Estado:** aprobada por el responsable el 30 de noviembre de 2026; las dudas de
clarificación siguen abiertas y bloquean las partes afectadas, no autoriza implementación.  
**Método:** spec-first, siguiendo la estructura de `mouredev/hello-sdd`.

## Contexto y objetivo

El cliente web existente permite autenticarse, consultar escenarios y realizar
prácticas simuladas. El backend `beta-v1` incorpora conversación con Gemini,
retroalimentación con evidencia, consentimientos, correo e indicadores agregados.
La beta final necesita integrar esas capacidades sin perder los flujos existentes,
confundir respaldo con IA real ni presentar actividad como mejora comunicativa.

El objetivo es ofrecer un recorrido web verificable desde el registro hasta la
consulta de resultados, con sesión segura, errores recuperables y datos propios
del usuario. Esta spec define el **qué y el porqué**, no la arquitectura.

## Fuentes y límites de interpretación

Rutas relativas a este archivo:

- [Reglas del cliente](../../AGENTS.md).
- [Guía de integración](../../../neurotalk-api/docs/entrega-beta/guia-integracion-frontend.md).
- [Specs del backend](../../../neurotalk-api/docs/entrega-beta/specs/).
- [Contrato REST](../../../neurotalk-api/docs/api.md).
- [Sesión web](../../../neurotalk-api/docs/sesion-web.md).
- [Evidencia de producción](../../../neurotalk-api/docs/evidencias/2026-11-29-beta-v1.md).

Las specs del backend aportan decisiones de negocio, pero no certifican por sí
solas su implementación. La evidencia identifica lo ejecutado, no valida toda la
interfaz. El contrato contiene texto histórico contradictorio que deberá aclararse
antes de implementar los comportamientos afectados.

El plan de proceso creado previamente en `docs/plan-sdd-beta-web.md` no sustituye
esta spec ni representa un plan técnico aprobado. La constitución tampoco se ha
aprobado; mientras tanto siguen vigentes las reglas de `AGENTS.md`.

## Usuarios / actores

- **Visitante adulto:** crea una cuenta o solicita recuperar su acceso.
- **Usuario autenticado:** practica, consulta resultados y gestiona su perfil.
- **Responsable/profesor:** prepara u observa una demostración con datos ficticios.
- **Backend NeuroTalk:** decide proveedor, permisos, elegibilidad, estados y métricas.
- **Servicios externos:** Gemini y Brevo, accesibles únicamente mediante el backend.

En los requisitos, **EL SISTEMA** se refiere al cliente web; las decisiones del
backend se consumen y muestran, no se reproducen ni se sustituyen en el cliente.

## Historias de usuario

- **H1:** Como visitante quiero comprender y aceptar los avisos antes de registrarme.
- **H2:** Como usuario quiero conservar mi sesión al recargar cuando el navegador
  permita la cookie, sin guardar credenciales en almacenamiento inseguro.
- **H3:** Como usuario quiero practicar con Gemini y saber si alguna respuesta fue simulada.
- **H4:** Como usuario quiero recuperar una operación sin perder ni duplicar mis mensajes.
- **H5:** Como usuario quiero pedir observaciones basadas en lo que realmente dije.
- **H6:** Como usuario quiero consultar mi historial y actividad sin mezclar proveedores.
- **H7:** Como usuario quiero verificar mi correo, recuperar el acceso y revocar el
  consentimiento para nuevas prácticas con IA.
- **H8:** Como responsable quiero evidencias que distingan lo probado de lo pendiente.

## Decisiones ya acordadas

| Tema | Decisión |
| --- | --- |
| Plataforma | Exclusivamente web; navegador estrecho no equivale a Android. |
| Proveedor predeterminado | Gemini para la beta, configurado por el servidor; sin selector de proveedor al crear prácticas. |
| Fallo técnico del modelo | Respaldo automático identificado; no lo decide ni lo genera el cliente. |
| Tres respaldos consecutivos | El backend activa simulación para el resto de la práctica; aviso persistente. |
| Bloqueo por seguridad | Fallo sin simulador; reintento explícito sujeto al estado permitido. |
| Feedback | Manual, sobre prácticas propias finalizadas; mínimo tres mensajes USER. |
| Feedback con respaldo | Permitido en prácticas declaradas GEMINI; mostrar la condición de respaldo. |
| Registro | Tres consentimientos explícitos; crear cuenta no inicia sesión automáticamente. |
| Revocación de IA | Afecta solo a prácticas nuevas; no altera las existentes. |
| Verificación de correo | Opcional para practicar. |
| Estadísticas | Descriptivas y separadas por proveedor declarado de la práctica. |

## Requisitos funcionales — criterios de aceptación en EARS

### Registro y acceso

- **RF-01:** CUANDO el visitante abra el registro, EL SISTEMA mostrará tres casillas
  independientes y desmarcadas para aviso de privacidad, procesamiento con IA y
  declaración de mayoría de edad, indicando que el texto se procesa en Google.
- **RF-02:** SI falta alguna aceptación, ENTONCES EL SISTEMA impedirá completar el
  registro y explicará qué aceptación falta; nunca enviará aceptaciones fijas que
  no correspondan a las acciones del visitante.
- **RF-03:** CUANDO el backend confirme el registro, EL SISTEMA informará que la cuenta
  fue creada y ofrecerá iniciar sesión sin considerarla autenticada automáticamente.
- **RF-04:** CUANDO se introduzcan datos de registro, acceso o nueva contraseña, EL
  SISTEMA validará los campos conforme al contrato y mostrará errores asociados a
  ellos; las contraseñas no se recortarán ni truncarán. El registro y la nueva
  contraseña exigirán al menos 12 caracteres y como máximo 72 bytes UTF-8.

### Sesión web

- **RF-05:** CUANDO el usuario inicie sesión, EL SISTEMA usará el flujo web del backend,
  mantendrá el access token solo en memoria y permitirá transportar el refresh
  únicamente mediante la cookie protegida, con credenciales y marcador CSRF exigidos.
- **RF-06:** CUANDO se recargue la web con una cookie de sesión válida y permitida por
  el navegador, EL SISTEMA intentará restaurar la sesión antes de resolver el acceso
  a pantallas protegidas, mostrando un estado de comprobación.
- **RF-07:** CUANDO una solicitud protegida requiera renovar sesión, EL SISTEMA
  coordinará una sola renovación a la vez, incluso entre pestañas, y reintentará
  la solicitud original como máximo una vez sin cambiar su identidad ni contenido.
- **RF-08:** SI la renovación o el reintento confirman que la sesión ya no es válida,
  ENTONCES EL SISTEMA limpiará el estado privado y volverá al acceso; un fallo de red
  por sí solo no se presentará como contraseña incorrecta ni como revocación confirmada.
- **RF-09:** CUANDO se confirme el cierre de sesión o la eliminación de la cuenta, EL
  SISTEMA retirará credenciales en memoria, datos privados y operaciones locales
  pendientes, e impedirá volver a mostrarlos mediante navegación anterior.

### Perfil y consentimientos

- **RF-10:** CUANDO se consulte el perfil, EL SISTEMA mostrará nombre, correo, zona
  horaria, estado de verificación y vigencia del consentimiento de IA según el backend.
- **RF-11:** CUANDO el usuario solicite revocar IA, EL SISTEMA explicará que afecta a
  prácticas nuevas, pedirá confirmación y actualizará el estado solo tras confirmación
  del backend, sin modificar ni borrar prácticas anteriores.
- **RF-12:** SI crear una práctica devuelve `AI_CONSENT_REQUIRED`, ENTONCES EL SISTEMA
  explicará que falta consentimiento vigente y permitirá consultar el perfil; no
  simulará una aceptación, no elegirá otro proveedor y no repetirá la creación en bucle.

### Correo y recuperación

- **RF-13:** CUANDO una cuenta no verificada solicite verificación desde el perfil, EL
  SISTEMA informará que se solicitó el envío al recibir 202; si el backend devuelve
  204 por verificación existente, reflejará ese estado sin afirmar un nuevo envío.
- **RF-14:** CUANDO se abra un enlace con `verify`, EL SISTEMA permitirá confirmar el
  token sin exigir sesión ni enviar Authorization, mostrará éxito o enlace inválido
  según el backend y retirará el token de la URL al terminar su tratamiento.
- **RF-15:** CUANDO un visitante solicite recuperar acceso mediante correo, EL SISTEMA
  mostrará el mismo mensaje genérico al recibir 202 exista o no la cuenta, sin
  asegurar que el correo fue entregado.
- **RF-16:** CUANDO se abra un enlace con `reset`, EL SISTEMA permitirá introducir y
  confirmar una nueva contraseña sin exigir sesión y sin exponer el token en mensajes
  o diagnósticos; lo retirará de la URL tras capturarlo para el flujo.
- **RF-17:** CUANDO el backend confirme el restablecimiento, EL SISTEMA limpiará su
  sesión local y operaciones privadas, informará que las sesiones anteriores fueron
  revocadas y volverá al acceso; no iniciará sesión automáticamente.
- **RF-18:** SI un enlace es inválido, venció o fue consumido, ENTONCES EL SISTEMA
  mostrará un mensaje genérico y ofrecerá volver al flujo de solicitud correspondiente,
  sin afirmar cuál de esos motivos ocurrió.
- **RF-19:** MIENTRAS el correo no esté verificado, EL SISTEMA informará ese estado
  sin bloquear la práctica por ese único motivo.

### Escenarios y creación de prácticas

- **RF-20:** CUANDO el usuario consulte o configure escenarios, EL SISTEMA conservará
  catálogo, búsqueda, detalle, dificultad y contexto permitido, y creará la práctica
  sin enviar un selector arbitrario de proveedor.
- **RF-21:** CUANDO se reintente una creación cuyo resultado sea incierto, EL SISTEMA
  conservará el mismo UUID y la misma configuración; si el servidor informa conflicto
  de idempotencia, lo explicará sin generar otra práctica automáticamente.
- **RF-22:** CUANDO el backend informe el proveedor de una práctica, EL SISTEMA
  mostrará su origen real; si el servidor está configurado en SIMULATED o la práctica
  es histórica simulada, nunca la etiquetará como Gemini.
- **RF-23:** SI se alcanza el máximo de cinco prácticas pendientes, ENTONCES EL SISTEMA
  explicará el límite y permitirá acceder a las pendientes para reanudar, finalizar
  o eliminar, sin intentar eludirlo.

### Conversación, respaldo y recuperación

- **RF-24:** CUANDO se confirme un mensaje del usuario, EL SISTEMA conservará su
  identidad y consultará la operación asociada mientras esté pendiente, sin presentar
  un mensaje del personaje hasta que exista una respuesta READY.
- **RF-25:** CUANDO se recupere una práctica, incluida una cuyo personaje inicia la
  conversación, EL SISTEMA mostrará los mensajes en orden y recuperará la operación
  pendiente conocida sin duplicar mensajes ya confirmados.
- **RF-26:** SI un envío tiene resultado incierto por desconexión o timeout, ENTONCES
  EL SISTEMA permitirá recuperarlo o reenviarlo con el mismo UUID y contenido; no
  interpretará la ausencia de respuesta HTTP como ausencia del mensaje en el servidor.
- **RF-27:** CUANDO una respuesta indique proveedor SIMULATED con motivo de respaldo,
  EL SISTEMA la identificará como respuesta simulada de respaldo, también después
  de recargar o consultar la conversación histórica.
- **RF-28:** MIENTRAS el backend indique `fallbackMode: true`, EL SISTEMA mantendrá
  visible que el resto de esa práctica usará el simulador, sin cambiar la etiqueta
  del proveedor declarado ni afirmar que esos turnos provienen de Gemini.
- **RF-29:** SI una operación falla con BLOCKED, ENTONCES EL SISTEMA explicará que el
  contenido fue bloqueado y ofrecerá reintento explícito cuando el estado lo permita;
  no insertará texto simulado ni intentará eludir el bloqueo.
- **RF-30:** CUANDO el usuario reintente una respuesta fallida recuperable, EL SISTEMA
  reutilizará la operación correspondiente; si recibe REPLY_SUPERSEDED, explicará que
  la conversación continuó y no ofrecerá seguir reintentando esa operación.
- **RF-31:** MIENTRAS una respuesta siga pendiente, EL SISTEMA mostrará su estado,
  evitará solicitudes de generación duplicadas y limitará las consultas automáticas;
  al agotar el ciclo, no inventará FAILED ni descartará el mensaje confirmado.
- **RF-32:** CUANDO el usuario pause, reanude o finalice una práctica, EL SISTEMA
  respetará el estado devuelto por el backend; mostrará CLOSING como cierre pendiente
  y no confundirá pausa con cancelación de una respuesta válida ya solicitada.
- **RF-33:** CUANDO se alcancen los avisos o límites de participación, EL SISTEMA
  mostrará los contadores autoritativos, advertirá desde 25 mensajes USER y no
  permitirá superar 30; no aceptará envíos vacíos ni de más de 2 000 puntos Unicode.
- **RF-34:** CUANDO se abandone, cierre o elimine una conversación, EL SISTEMA evitará
  que respuestas tardías de esa vista se inserten en otra práctica o en otra sesión;
  no afirmará que cerrar el navegador garantiza notificar al backend.

### Resultado y retroalimentación

- **RF-35:** CUANDO una práctica finalice, EL SISTEMA mostrará sus métricas reales y el
  estado de feedback por separado, sin solicitar generación automáticamente.
- **RF-36:** CUANDO el usuario pida feedback de una práctica elegible, EL SISTEMA
  realizará una solicitud explícita y distinguirá NOT_REQUESTED, PENDING, PROCESSING,
  READY, FAILED, INSUFFICIENT y NOT_AVAILABLE según el backend, sin bloquear la vista.
- **RF-37:** SI la práctica tiene participación insuficiente o es originalmente
  simulada, ENTONCES EL SISTEMA mostrará la explicación correspondiente y no ofrecerá
  un feedback ficticio ni repetirá solicitudes para eludir la elegibilidad.
- **RF-38:** CUANDO el feedback esté READY, EL SISTEMA mostrará resumen, fortalezas,
  aspectos por practicar y recomendación; presentará cada evidencia como cita textual
  y advertirá si el resultado indica uso de respaldo.
- **RF-39:** SI el feedback falla, ENTONCES EL SISTEMA mostrará el motivo seguro y una
  acción explícita de reintento cuando corresponda; conservará la práctica finalizada
  y no iniciará reintentos automáticos que consuman cuota.
- **RF-40:** CUANDO se vuelva a abrir un resultado READY, EL SISTEMA consultará el
  feedback existente sin ofrecer regenerarlo, editarlo ni crear otro resultado visible.

### Historial y actividad

- **RF-41:** CUANDO se abra el historial, EL SISTEMA permitirá consultar prácticas
  finalizadas por proveedor y periodo, y conservará los filtros existentes de escenario
  y dificultad; mostrará disponibilidad de feedback sin cargar su contenido para cada fila.
- **RF-42:** CUANDO el usuario solicite más resultados, EL SISTEMA usará el cursor
  recibido; al cambiar filtros reiniciará la lista y no mezclará filas ni respuestas
  tardías de una consulta anterior.
- **RF-43:** CUANDO se consulte actividad, EL SISTEMA solicitará estadísticas del
  backend con un proveedor explícito, GEMINI inicialmente, y permitirá consultar
  SIMULATED por separado sin sumar ambos modos.
- **RF-44:** CUANDO se muestren periodos y métricas, EL SISTEMA respetará la zona horaria
  y definición de elegibilidad informadas; usará el intervalo desde inclusivo hasta
  exclusivo y rechazará rangos vacíos, invertidos o superiores a 366 días. Sin periodo
  personalizado usará el periodo de 30 días resuelto por el backend.
- **RF-45:** CUANDO existan datos, EL SISTEMA mostrará prácticas, tiempo, actividad por
  día, distribuciones por categoría/dificultad y escenario frecuente según la respuesta;
  cualquier porcentaje se calculará sobre el total de prácticas elegibles del periodo.
- **RF-46:** SI no existen datos o hay empate, ENTONCES EL SISTEMA mostrará ceros y
  estados vacíos, o indicará que hay escenarios empatados, sin inventar un ganador
  único ni el número de escenarios empatados.
- **RF-47:** CUANDO se confirme la eliminación de una práctica, EL SISTEMA la retirará
  del historial y actualizará la actividad afectada, sin conservar su feedback en vistas
  posteriores; las acciones de borrado de práctica o cuenta requerirán confirmación.

### Errores y presentación

- **RF-48:** SI una operación falla, ENTONCES EL SISTEMA mostrará un mensaje seguro en
  español basado en el error normalizado, distinguirá problemas de conexión de errores
  de negocio y ofrecerá el identificador de solicitud disponible para soporte, sin
  mostrar respuestas crudas de red ni secretos.
- **RF-49:** MIENTRAS una acción esté en curso, EL SISTEMA mostrará su estado y evitará
  activaciones duplicadas; ante error conservará los datos no sensibles necesarios
  para corregir o reintentar la acción sin alterar su identidad.
- **RF-50:** EL SISTEMA no presentará respuestas o feedback como diagnóstico clínico,
  puntuación, nivel, comparación con otras personas ni prueba de mejora comunicativa.

## Requisitos no funcionales

- **RNF-01 — Plataforma:** web de escritorio y web estrecha; validar al menos a
  1366 × 900 y 390 × 844 sin desbordamiento horizontal que impida el recorrido.
- **RNF-02 — Accesibilidad:** campos y casillas con etiquetas, errores textuales,
  acciones operables por teclado y foco visible; los avisos no dependerán solo del color.
- **RNF-03 — Privacidad:** sin tokens, contraseñas, cookies, enlaces de acción ni
  conversaciones en logs o evidencias. Sin persistencia de credenciales en
  localStorage/sessionStorage. Ninguna clave de Gemini o Brevo en el cliente.
- **RNF-04 — Integridad:** UUID estables en reintentos y servidor autoritativo para
  proveedor, límites, tiempos, estados, permisos y métricas.
- **RNF-05 — Texto no confiable:** respuestas, feedback y citas se mostrarán como
  texto, sin ejecutar HTML, comandos ni convertir enlaces del modelo en acciones.
- **RNF-06 — Idioma y diseño:** mensajes/documentación en español, código en inglés;
  conservar el lenguaje visual de Figma sin introducir sus datos ilustrativos.
- **RNF-07 — Resiliencia:** consultas acotadas y espera creciente, sin bucles infinitos;
  cancelar o ignorar resultados de vistas obsoletas, logout y borrados confirmados.
- **RNF-08 — Pruebas y costo:** automatización con proveedores y correo falsos; ninguna
  prueba automatizada consumirá cuota real ni enviará correos reales.
- **RNF-09 — Evidencia:** cada resultado indicará fecha, entorno y versión cuando esté
  disponible, distinguiendo prueba unitaria, E2E web, navegador real y servicio desplegado.

## Casos límite obligatorios

| Caso | Requisitos relacionados |
| --- | --- |
| Aceptación parcial, correo duplicado y contraseña con Unicode en el límite de bytes | RF-01–04 |
| Recarga, access vencido, refresh rotado y renovación simultánea en dos pestañas | RF-05–08 |
| Cookies de terceros bloqueadas, CORS rechazado y desconexión durante refresh | RF-06–08, RF-48 |
| Cuenta antigua sin consentimiento y revocación con una práctica en curso | RF-10–12 |
| Enlace inválido, consumido, vencido o abierto sin sesión/con otra sesión | RF-14–18 |
| Correo no configurado, envío rechazado y recuperación de cuenta inexistente | RF-13, RF-15, RF-48 |
| Recarga después de perder la respuesta HTTP de una creación o del mensaje 30 | RF-21, RF-25–26, RF-33 |
| Personaje que inicia, cuota agotada, timeout, respuesta vacía y tercer respaldo | RF-25, RF-27–31 |
| BLOCKED y reintento de operación sustituida por un turno posterior | RF-29–30 |
| Pausa, cierre, borrado o salida mientras llega una respuesta | RF-32, RF-34 |
| Resultado con 0, 1, 2 y 3 mensajes USER; práctica GEMINI con respaldo | RF-35–38 |
| Feedback pendiente, fallo, reintento simultáneo y reapertura de READY | RF-36, RF-39–40 |
| Historial con varias páginas; cambio de filtro durante una consulta | RF-41–42 |
| Zona horaria con cambio de horario, periodo vacío y empate múltiple | RF-44–46 |
| Borrado con una consulta de actividad o feedback todavía en curso | RF-34, RF-47 |

## Fuera de alcance

- Android Studio, emuladores, validación nativa y distribución móvil.
- Selector de proveedor al crear prácticas o llamadas directas a IA/correo desde el cliente.
- OpenAI, proveedores alternativos, facturación o cambios de cuota/modelo.
- Voz, audio, imágenes, streaming o herramientas ejecutadas por el modelo.
- Puntuaciones, diagnósticos, comparaciones y supuestas mejoras comunicativas.
- Edición/regeneración de feedback READY; exportación de datos y análisis predictivo.
- Cambios de correo, segundo factor o revisión legal de avisos.
- Rediseño general, cambio de stack, migraciones o modificaciones del backend.
- Dominio propio, proxy, publicación y despliegue sin autorización separada.

## Criterios de finalización

1. Spec aprobada y dudas bloqueantes de contrato/producto resueltas antes de implementar
   las partes afectadas; constitución o principios vigentes revisados explícitamente.
2. Matriz RF/RNF → prueba o comprobación → resultado → evidencia, sin declarar cubierto
   un requisito solo porque existan pruebas del backend.
3. `npm run typecheck`, `npm test` y `npm run build:web` satisfactorios para la versión
   candidata; pruebas E2E web ejecutadas en entorno aislado y con resultado registrado.
4. Recorrido web: registro con consentimientos, acceso, restauración, escenario,
   conversación, cierre, feedback manual, historial, estadísticas y borrado.
5. Respaldo, BLOCKED, red incierta, sesión concurrente y estados vacíos verificados con
   datos controlados; simulaciones identificadas como tales.
6. Enlaces de verificación y recuperación validados en navegador; entrega real de correo
   desde producción registrada aparte si se autoriza. Una respuesta 202 no prueba entrega.
7. Cookies/recarga/renovación verificadas en navegador contra el entorno objetivo, con
   navegador y política de cookies registrados. Si infraestructura impide cumplirlo,
   registrar el bloqueo: no declarar satisfecho el criterio mediante pruebas HTTP aisladas.
8. Recorrido real con Gemini contra el entorno objetivo solo con autorización para cuota
   y datos ficticios; registrar la evidencia sin conversaciones ni credenciales.
9. README afectados y registro de desarrollo actualizados; riesgos de dependencias
   revisados antes de proponer publicación. No se declara prueba Android ni despliegue
   por el hecho de exportar web.

## Dudas abiertas para clarificación

No son decisiones nuevas sobre Gemini o respaldo: esas ya están acordadas.

- **DA-01 — Contrato contradictorio. [RESUELTA el 30/11/2026]** Verificado en el código
  local del backend y documentado en [contract.md](contract.md). Los párrafos históricos
  de `api.md` describen una versión anterior; la comparación con el servicio desplegado
  sigue siendo un criterio de cierre (T28/T29).
- **DA-02 — Lectura de feedback. [RESUELTA el 30/11/2026]** No existe
  `GET /practices/:id/feedback`. La lectura es `GET /practices/:id/result`; el detalle
  de práctica solo aporta el estado. Ver [contract.md](contract.md).
- **DA-03 — Consentimiento revocado. [RESUELTA el 30/11/2026]** El backend expone
  revocación pero no reaceptación de `AI_PROCESSING`. La web solo revoca y explica el
  efecto; reactivar la IA exigiría un cambio de backend fuera de alcance.
- **DA-04 — Espera agotada. [RESUELTA el 30/11/2026]** Al terminar el ciclo de esperas,
  el cliente muestra «La respuesta sigue pendiente» y ofrece **«Consultar estado»**, que
  solo vuelve a leer la operación existente: no reenvía el mensaje ni inicia otra
  generación. No se declara `FAILED` ni se ofrece reintento de generación hasta que el
  backend lo indique. El mismo criterio se aplica al feedback pendiente.
- **DA-05 — Enlaces en conflicto. [RESUELTA el 30/11/2026]** Si una URL trae `verify` y
  `reset` a la vez, o un parámetro sensible repetido, no se consume ningún token: se
  retiran los parámetros, se muestra un mensaje neutral y se ofrece volver al acceso.
  Un enlace único abierto con otra sesión usa mensajes que no afirman a qué cuenta
  pertenece. Al completar el restablecimiento se limpia la sesión local.
- **DA-06 — Avisos. [RESUELTA el 30/11/2026, con pendiente documental]** Se conserva la
  versión `beta-1` registrada por el backend. Textos aprobados:
  - Privacidad: «He leído y acepto el Aviso de privacidad de NeuroTalk, versión beta-1».
  - IA: «Acepto que el contenido de mis prácticas se envíe a Google Gemini para generar
    respuestas y retroalimentación. Entiendo que pueden contener errores y no
    constituyen atención ni diagnóstico clínico».
  - Mayoría de edad: «Declaro que tengo 18 años o más».
  El 30/11/2026 se redactó `docs/aviso-privacidad.md` (borrador técnico `beta-1`) con los
  datos tratados, proveedores, conservación, derechos y límites. Queda pendiente completar
  responsable/contacto, revisión legal, condiciones del nivel gratuito de Gemini y publicar
  el aviso en una URL estable enlazada desde el registro. Esta spec no implica aprobación
  legal.


## Regla de cambios

Cualquier cambio de alcance o comportamiento se reflejará primero en esta spec y
se aprobará antes de actualizar plan técnico, tareas, pruebas y código. Tras la
aprobación se permite redactar el plan técnico; las dudas abiertas deben resolverse
antes de implementar las partes afectadas. No implica implementación automática.
