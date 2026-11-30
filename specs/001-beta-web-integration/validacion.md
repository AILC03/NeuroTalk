# Validación de la spec — Integración web de la beta

**Fecha:** 30 de noviembre de 2026.  
**Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md) · **Tareas:** [tasks.md](tasks.md).  
**Código:** `main` = `dev` en el commit publicado en Vercel.

## Método

Se recorre cada requisito funcional y no funcional asignando la evidencia disponible:
pruebas unitarias (`npm test`), E2E aisladas sobre PostgreSQL en Docker, recorrido real
contra Vercel + Render (evidencia en `docs/evidencias/2026-11-30-beta-web-produccion.md`)
y revisión de código cuando el estado no es alcanzable en el entorno.

Escala:

- **Cumplido:** existe una comprobación ejecutada que lo demuestra.
- **Parcial:** el camino principal está comprobado, pero algún estado o variante no se
  pudo provocar en el entorno disponible.
- **No verificado:** solo hay código o diseño; no se ejecutó.

## Requisitos funcionales

| RF | Evidencia | Resultado |
| --- | --- | --- |
| RF-01 | E2E accesibilidad: tres casillas desmarcadas, etiquetadas, activables con teclado; recorrido real de registro | Cumplido |
| RF-02 | Prueba unitaria que nombra las aceptaciones faltantes; E2E con mensaje visible | Cumplido |
| RF-03 | Registro real 201 sin sesión iniciada y aviso de cuenta creada | Cumplido |
| RF-04 | Validación 12 caracteres / 72 bytes / confirmación; probada en unitarias y E2E | Cumplido |
| RF-05 | Cookie `HttpOnly; Secure; SameSite=None` verificada en producción; access solo en memoria | Cumplido |
| RF-06 | Recarga del sitio publicado restaura la sesión | Cumplido |
| RF-07 | Dos pestañas recargando a la vez conservan la sesión (Web Locks) | Cumplido |
| RF-08 | Unitarias: red ≠ sesión vencida; 401 confirmado limpia; E2E de cierre remoto | Cumplido |
| RF-09 | E2E: cierre de sesión limpia la otra pestaña y la ruta privada; epoch en unitarias | Cumplido |
| RF-10 | Perfil real devuelve zona, verificación y consentimientos `beta-1`; pantalla los muestra | Cumplido |
| RF-11 | Confirmación y texto de revocación implementados; **no se ejecutó una revocación real** | Parcial |
| RF-12 | Manejo de `AI_CONSENT_REQUIRED` con acceso al perfil; **no provocado con cuenta sin IA** | Parcial |
| RF-13 | Solicitud real 202 y correo recibido; 204 documentado en contrato | Cumplido |
| RF-14 | Enlace `?verify=` confirmado desde el navegador; `emailVerifiedAt` marcado en servidor | Cumplido |
| RF-15 | Solicitud real 202 genérica; correo de recuperación recibido | Cumplido |
| RF-16 | Formulario de nueva contraseña visto y completado por el responsable | Cumplido |
| RF-17 | Tras el cambio, la contraseña anterior devuelve 401 (sesiones revocadas) | Cumplido |
| RF-18 | E2E de token inválido en verificación y de enlace ambiguo; **reset inválido no ejecutado** | Parcial |
| RF-19 | Se practicó sin correo verificado y luego se verificó sin bloqueo | Cumplido |
| RF-20 | E2E: catálogo, detalle, dificultad y contexto; creación sin selector de proveedor | Cumplido |
| RF-21 | Unitaria de carga estable y UUID; **no se forzó un conflicto de idempotencia real** | Parcial |
| RF-22 | Producción: práctica y respuestas con `provider: GEMINI`; etiquetas por proveedor en UI | Cumplido |
| RF-23 | Manejo del límite de cinco pendientes implementado; **no alcanzado** | Parcial |
| RF-24 | E2E: mensaje confirmado visible y respuesta del personaje tras `READY` | Cumplido |
| RF-25 | E2E y producción: recuperación de práctica y operación pendiente sin duplicar | Cumplido |
| RF-26 | Envío incierto conserva UUID y contenido; **no se perdió una respuesta HTTP real** | Parcial |
| RF-27 | Unitaria de etiquetas; producción con respaldo nulo; **respaldo real no provocado** | Parcial |
| RF-28 | Aviso de `fallbackMode` desde el servidor; **no se alcanzó el tercer respaldo** | Parcial |
| RF-29 | Mensaje de `BLOCKED` implementado; **el proveedor no bloqueó contenido en la prueba** | Parcial |
| RF-30 | Mensaje de `REPLY_SUPERSEDED` implementado; **estado no reproducido** | No verificado |
| RF-31 | Unitarias del ciclo: sin solapamiento, agotamiento, consulta manual que solo lee | Cumplido |
| RF-32 | E2E: pausa, recarga y reanudación; cierre en producción | Cumplido |
| RF-33 | Contadores y aviso desde 25 implementados; **límite de 30 no alcanzado** | Parcial |
| RF-34 | Ciclo detenido al desmontar/ocultar (unitarias y revisión); **no probado con respuesta tardía real** | Parcial |
| RF-35 | Producción: resultado con métricas reales y estado de feedback | Cumplido |
| RF-36 | Producción: solicitud manual → `READY`; E2E de práctica simulada `NOT_AVAILABLE` | Cumplido |
| RF-37 | `NOT_AVAILABLE` verificado; **`INSUFFICIENT` no provocado en producción** | Parcial |
| RF-38 | Feedback `READY` con resumen, fortalezas, aspectos, recomendación y citas mostradas | Cumplido |
| RF-39 | Reintento explícito implementado; **fallo de generación no provocado** | Parcial |
| RF-40 | No se ofrece regenerar un `READY`; reapertura no ejecutada con datos reales | Parcial |
| RF-41 | Historial con filtros de proveedor y periodo; `hasFeedback` en tarjetas | Cumplido |
| RF-42 | Paginación por cursor y deduplicación; **no se recorrió una segunda página real** | Parcial |
| RF-43 | Estadísticas de GEMINI verificadas; **vista de SIMULATED no consultada en producción** | Parcial |
| RF-44 | Zona `America/Tijuana` y periodo del servidor; unitarias de cambio de mes | Cumplido |
| RF-45 | Totales reales y distribuciones; **porcentajes con varias categorías no observados** | Parcial |
| RF-46 | Unitarias de vacío y empate; estado vacío cubierto en E2E | Cumplido |
| RF-47 | E2E: borrar práctica la retira y actualiza vistas | Cumplido |
| RF-48 | Errores seguros, `requestId` y mensajes de red en unitarias y E2E | Cumplido |
| RF-49 | Botones con estado de carga y bloqueo de dobles acciones en E2E | Cumplido |
| RF-50 | Sin puntuaciones ni comparaciones en UI, feedback ni estadísticas | Cumplido |

## Requisitos no funcionales

| RNF | Evidencia | Resultado |
| --- | --- | --- |
| RNF-01 Web | E2E a 1366×900 y 390×844 sin desbordamiento | Cumplido |
| RNF-02 Accesibilidad | Teclado, foco, `aria-invalid`, casillas con Espacio, avisos textuales | Cumplido |
| RNF-03 Privacidad | Sin secretos en archivos rastreados; sin credenciales en storage; cookie `HttpOnly` | Cumplido |
| RNF-04 Integridad | UUID estables; proveedor, límites y estados del servidor | Cumplido |
| RNF-05 Texto no confiable | Contenido mostrado como texto; sin HTML ejecutable | Cumplido |
| RNF-06 Idioma y diseño | Español en UI; nombres en inglés; sin cifras ilustrativas | Cumplido |
| RNF-07 Resiliencia | Consultas acotadas, sin solapamiento ni bucles; limpieza al salir | Cumplido |
| RNF-08 Pruebas y costo | Automatización con backend `SIMULATED`; sin Gemini ni correos en tests | Cumplido |
| RNF-09 Evidencia | Fechas, entorno y resultados registrados; distingue web de Android | Cumplido |

## Veredicto

**La spec se considera cumplida con observaciones.** Los recorridos principales están
demostrados en producción: registro con consentimientos, sesión web real con cookie segura,
práctica con Gemini, feedback, estadísticas, verificación de correo y recuperación de
contraseña.

No se declara cumplimiento pleno porque:

1. Doce requisitos quedan **parciales** por estados que el entorno no permitió provocar
   (respaldo real, bloqueo del proveedor, `REPLY_SUPERSEDED`, participación insuficiente,
   límite de 5 prácticas, límite de 30 mensajes, conflicto de idempotencia, segunda página
   de historial, estadísticas de SIMULATED y revocación real de IA).
2. La cobertura de navegador es **uno**: Edge headless. No se probaron otros navegadores ni
   dispositivos.
3. **No hay pruebas Android**: el alcance aprobado es web.
4. La auditoría de dependencias mantiene alertas transitivas; no autoriza publicación como
   producto, solo la entrega escolar.
5. El aviso de privacidad sigue siendo un **borrador técnico** pendiente de revisión legal
   y de publicarse en una URL enlazada desde el registro.

## Qué cerraría cada hueco

- Provocar respaldo y bloqueo con dobles de red en E2E de UI, no solo en unitarias.
- Alcanzar los límites de prácticas y mensajes con datos de prueba.
- Ejecutar la revocación de IA y el rechazo `AI_CONSENT_REQUIRED` con una cuenta dedicada.
- Recorrer una segunda página de historial y consultar estadísticas de SIMULATED.
- Repetir la sesión en un navegador normal, además de headless.
