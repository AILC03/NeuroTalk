# Plan de trabajo SDD — Integración de la beta web

**Fecha:** 30 de noviembre de 2026  
**Estado:** propuesta pendiente de aprobación.  
**Referencia metodológica:** [hello-sdd de MoureDev](https://github.com/mouredev/hello-sdd).

## 1. Objetivo

Integrar el cliente web existente con el backend `beta-v1` mediante un proceso
spec-first: acordar los comportamientos esperados, aclarar dudas y aprobar la
especificación antes de diseñar e implementar los cambios.

Este documento organiza el proceso; **no sustituye la spec ni es el plan técnico
definitivo**. No autoriza implementación, despliegues ni cambios en el backend.

## 2. Fuentes y situación inicial

- Reglas vigentes: `AGENTS.md` de este repositorio.
- Evidencia backend: `../neurotalk-api/docs/evidencias/2026-11-29-beta-v1.md`.
- Guía de integración: `../neurotalk-api/docs/entrega-beta/guia-integracion-frontend.md`.
- Contrato por revisar antes de especificar: `../neurotalk-api/docs/api.md`.
- Sesión web por revisar: `../neurotalk-api/docs/sesion-web.md`.
- Estado previo del cliente: `README.md`, `docs/registro-desarrollo.md`, código y pruebas.
- Diseño visual: Figma indicado en el README; no usar cifras ilustrativas como datos reales.

La evidencia reporta prácticas y feedback con Gemini en producción, pero no valida
cookies desde un navegador entre Vercel y Render ni envío de correo desde Render.
El uso de `platform: android` en aquel recorrido no constituye una prueba nativa.
Las pruebas históricas del cliente no certifican la integración nueva.

## 3. Alcance propuesto

Solo web, tanto escritorio como navegador estrecho:

1. Registro con tres consentimientos explícitos.
2. Inicio, renovación, restauración y cierre de sesión seguros.
3. Perfil: consentimiento de IA y estado de verificación del correo.
4. Verificación de correo y recuperación de contraseña desde enlaces.
5. Prácticas reales y simuladas según el contrato, con proveedor y respaldo visibles.
6. Respuestas pendientes, errores y reintentos sin duplicar operaciones.
7. Retroalimentación manual con estados y citas de evidencia.
8. Historial filtrado y paginado mediante cursor.
9. Estadísticas del servidor separadas por proveedor y de carácter descriptivo.
10. Mensajes seguros, accesibilidad básica y estados de carga, vacío y error.

El alcance debe aprobarse en la spec. No se asumirá que estos comportamientos faltan
por completo: primero se contrastarán con la implementación actual.

### Fuera de alcance

- Android Studio, emuladores, pruebas nativas y distribución móvil.
- Llamadas directas a proveedores de IA o correo desde el cliente; no añadir OpenAI.
- Secretos en `EXPO_PUBLIC_*`, logs, capturas o archivos versionados.
- Puntuaciones, niveles, comparaciones o afirmaciones de mejora comunicativa.
- Rediseño general, cambio de stack o refactorizaciones ajenas a la integración.
- Cambios de infraestructura, dominios, backend, publicación o despliegue sin autorización.

## 4. Fases y puntos de aprobación

### Fase 0 — Inventario y contraste

- Leer el contrato y las reglas aplicables antes de proponer comportamientos.
- Revisar autenticación, transporte HTTP, tipos, navegación, pantallas y pruebas.
- Preparar una matriz: capacidad, estado actual, cambio requerido, fuente y duda.
- Identificar diferencias entre documentación histórica y beta sin borrar evidencia previa.
- Verificar requisitos y aislamiento del servidor E2E antes de ejecutarlo.

**Salida:** diagnóstico presentado al responsable, sin cambios de código.

### Fase 1 — Constitución

Proponer `docs/constitution.md` con principios breves y verificables: alcance web,
contrato REST autoritativo, seguridad de sesión, veracidad de datos/proveedor,
idempotencia, calidad y trazabilidad, idioma y respeto del trabajo existente.

Revisar expresamente las referencias históricas a una entrega exclusivamente
simulada: no tratarlas como autorización tácita para cambiar el producto.

**Puerta de aprobación:** el responsable acepta los principios y su compatibilidad
con `AGENTS.md` antes de redactar la spec definitiva.

### Fase 2 — Especificación

Realizar una entrevista de hasta seis preguntas iniciales, **una por una**,
centradas en decisiones que las fuentes no resuelven. Las dudas bloqueantes que
persistan se registrarán, no se resolverán mediante suposiciones.

Proponer `specs/001-beta-web-integration/spec.md` con:

- Contexto y objetivo; usuarios y actores.
- Historias de usuario.
- Requisitos funcionales numerados `RF-x` en EARS.
- Requisitos no funcionales verificables.
- Casos límite, fuera de alcance y criterios de finalización.
- Dudas marcadas `[NECESITA ACLARACIÓN]`.

La spec describirá el **qué y el porqué**, no módulos ni algoritmos. Ejemplo de
formato, todavía no aprobado:

> RF-x: CUANDO una respuesta provenga del simulador como respaldo, EL SISTEMA
> informará al usuario de que esa respuesta no proviene del modelo real.

### Fase 3 — Clarificación

Revisar la spec como QA: ambigüedades, contradicciones, casos límite omitidos y
conflictos con la constitución. Separar detección de problemas de decisiones.

Resolver con el responsable, como mínimo, las dudas que sigan abiertas sobre:

- Renovación de sesión concurrente entre pestañas y cookies entre dominios.
- Consentimiento revocado, acceso al simulador y prácticas reales ya iniciadas.
- Operaciones que sigan pendientes al agotar las consultas previstas.
- Consulta de feedback en proceso y recuperación después de recargar.
- Enlaces inválidos, vencidos, reutilizados o abiertos con una sesión distinta.
- Interpretación de periodos, elegibilidad y empates estadísticos según el contrato.

**Puerta de aprobación:** spec aceptada y dudas bloqueantes resueltas antes del
plan técnico. Si el contrato no define algo, registrarlo para consulta al backend.

### Fase 4 — Plan técnico

Solo con constitución y spec aprobadas, redactar
`specs/001-beta-web-integration/plan.md`:

- Módulos afectados y responsabilidades, aprovechando la estructura existente.
- Tipos, contratos REST, estados y flujo de datos.
- Navegación para enlaces de correo y limpieza de parámetros sensibles.
- Renovación de sesión, cancelación de consultas y recuperación de operaciones.
- Decisiones justificadas, alternativas descartadas y riesgos.
- Estrategia de pruebas y correspondencia de cada parte con sus `RF-x`.
- Necesidades de configuración o backend que requieran autorización separada.

**Puerta de aprobación:** revisión técnica antes de convertirlo en trabajo ejecutable.

### Fase 5 — Tareas

Redactar `specs/001-beta-web-integration/tasks.md` con tareas pequeñas, idealmente
de 20–30 minutos; dividir las que excedan ese tamaño. Ordenarlas por dependencia.
Cada tarea tendrá checkbox, identificador, RF cubiertos, pruebas y una condición
**«Hecho cuando»** verificable. No asignar duración total antes del diagnóstico.

Orden orientativo, sujeto al plan aprobado:

1. Contratos, transporte y sesión.
2. Registro, consentimientos y perfil.
3. Enlaces y flujos de correo.
4. Conversación, proveedor, respaldo y recuperación.
5. Resultado y feedback.
6. Historial y estadísticas.
7. Regresión, documentación y evidencias.

### Fase 6 — Implementación controlada

Con autorización de implementación, ejecutar **una tarea cada vez**: escribir o
adaptar primero las pruebas, implementar, comprobar y detenerse al terminar.
Marcarla solo cuando cumpla su condición de cierre.

Actualizar los README de carpetas propias de `src` si cambian sus responsabilidades
y registrar avances/pruebas en `docs/registro-desarrollo.md`. No sobrescribir cambios
ajenos ni modificar el backend como efecto secundario.

### Fase 7 — Validación y cierre

Construir una matriz `RF → prueba/evidencia → resultado → pendiente`. Ejecutar:

```powershell
npm run typecheck
npm test
npm run build:web
```

Ejecutar `npm run test:e2e` una vez comprobado su entorno aislado. Complementar con
pruebas web de registro, recarga, concurrencia, conversación, feedback, filtros,
correo y borrado, según la spec aprobada. Las simulaciones de red no sustituyen
la verificación de cookies ni el envío real de correo.

Las pruebas contra producción requieren acordar previamente cuenta ficticia,
consumo de cuota/correos y limpieza de datos. No crear ni eliminar cuentas reales.
No registrar tokens ni contenido privado como evidencia.

Actualizar el estado de dependencias antes de proponer una publicación: existen
alertas históricas documentadas, cuyo estado actual aún no se ha comprobado.

**Cierre:** todos los RF aprobados cuentan con evidencia satisfactoria; los bloqueos
externos y pruebas no realizadas quedan explícitos. No declarar la beta validada
si faltan criterios obligatorios. La publicación requiere autorización independiente.

### Fase 8 — Cambios posteriores

Ante un requisito nuevo: actualizar primero la spec y mostrar el cambio para
aprobación; después ajustar plan, tareas, pruebas y código. No implementar pedidos
ambiguos sin aclarar su efecto sobre el alcance.

## 5. Riesgos a seguir

| Riesgo | Tratamiento previsto |
| --- | --- |
| Cookies bloqueadas entre Vercel y Render | Verificar en navegador; si exige dominio/proxy, solicitar decisión. Nunca guardar refresh en localStorage. |
| Rotación concurrente entre pestañas | Acordar el comportamiento y diseñar una prueba específica. |
| Gemini o correo no disponibles | Estados y recuperación explícitos, sin ocultar el simulador ni inventar resultados. |
| Reintentos tras fallos ambiguos | Mantener UUID y respetar operaciones/idempotencia del contrato. |
| Desfase entre guía, contrato y cliente | Resolver antes de implementar; no inventar campos ni endpoints. |
| Evidencia incompleta o pruebas con datos reales | Aislar pruebas y distinguir automatización, recorrido manual y producción. |

## 6. Próximo paso

Aprobar o ajustar este plan de proceso. Después realizar el inventario y presentar
la propuesta de constitución; **no comenzar todavía la implementación**.
