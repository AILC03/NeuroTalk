# Encargo para redactar el documento académico «Avance 2 — NeuroTalk»

> Este archivo es una guía para otro agente de IA. **No es el documento entregable**. Redacta el informe en español, con estilo académico claro y verificable, basándote en el Avance 1 y en el estado real de ambos proyectos. No inventes comprobaciones, porcentajes, testimonios, fechas de entrega ni resultados.

## Fuentes que debes consultar antes de redactar

1. `D:\escuela\9no\IA\avance1.pdf`, especialmente pp. 4 (objetivo y cronograma), 7–12 (alcance), 23–25 (arquitectura preliminar) y 31–34 (compromisos específicos del Avance 2). Recupera de allí los datos institucionales de portada; **confirma** unidad y fecha del Avance 2 con el responsable, no copies automáticamente los del Avance 1.
2. `neurotalk-app/README.md`, `docs/avance-2-web.md`, `docs/registro-desarrollo.md`, `docs/manual-usuario.md`, `docs/seguridad-dependencias.md`, `docs/evidencias/README.md` y, si es necesario, el código de `src/features/`.
3. `neurotalk-api/README.md`, `docs/registro-desarrollo.md`, `docs/arquitectura.md`, `docs/modelo-de-datos.md`, `docs/api.md`, `docs/desarrollo-local.md`, `prisma/schema.prisma` y `src/conversation/provider.ts`.
4. Revisa los archivos actuales y el estado de las pruebas antes de fijar cifras definitivas: las entradas históricas de los registros no sustituyen la verificación de la versión que se entregará. No leas ni publiques `.env`, secretos, tokens ni conversaciones reales.

Las rutas relativas de cliente anteriores se entienden desde `neurotalk-app/`; las de API, desde `neurotalk-api/`. Son **dos repositorios distintos**.

## Mensaje central y alcance

NeuroTalk pasó del diseño conceptual del Avance 1 a un **prototipo web funcional** con frontend Expo/React Native Web + TypeScript, API REST Express/Node.js + TypeScript y PostgreSQL administrado mediante Prisma. La demostración del Avance 2 se centra en **web**; la validación nativa móvil quedó aplazada. El chat usa un **proveedor simulado de guiones en el backend**, no un LLM. Existen resultado con métricas de actividad, historial e indicadores descriptivos iniciales, pero **no hay feedback personalizado ni evaluación de habilidades**. Evita llamar «conversación con IA real» a la simulación.

## Estructura recomendada del informe

1. **Portada e índice.** Mantener la identidad institucional del Avance 1; actualizar título, fecha y unidad previa confirmación.
2. **Introducción y objetivo del avance.** Resumir en uno o dos párrafos la finalidad de NeuroTalk y el salto de wireframes/arquitectura a prototipo navegable. Aclarar que la entrega es web.
3. **Desarrollo funcional parcial.** Describir registro/login y perfil; Inicio y navegación; biblioteca y búsqueda de nueve escenarios laborales, académicos y cotidianos; detalle y configuración de dificultad/contexto; creación de práctica; mensajes simulados almacenados; pausa/reanudación/cierre; resultado, historial y progreso descriptivo. Distinguir función implementada de función planeada.
4. **Prototipo y demostración.** Presentar enlace público, instrucciones cortas y recorrido de prueba (texto propuesto abajo). Aclarar explícitamente si el recorrido público completo fue validado o solo existe el frontend publicado.
5. **Arquitectura y base de datos.** Diagrama actualizado: navegador web → API REST → PostgreSQL/Prisma; API → `SimulatedProvider`. OpenAI debe aparecer solo como componente futuro punteado. Mostrar relaciones `User` 1:N `PracticeSession`; `Scenario` 1:N `ScenarioVersion` 1:N `PracticeSession`; `PracticeSession` 1:N `Message`, 1:N `PracticeActivity`, 1:N `ReplyOperation` y 0:1 `Feedback`. Explicar autenticación y persistencia sin exponer datos privados. El esquema incluye además `AuthSession`, `AuthActionToken` y `UserConsent`; **la existencia de tablas no demuestra que correo/consentimientos finales estén operativos**. Referenciar migraciones, seed de nueve escenarios y conexión mediante API, no acceso directo del navegador a la base.
6. **Evidencias.** Priorizar enlace y guía navegable. Añadir solo 2–3 capturas reales y pertinentes, por ejemplo `docs/evidencias/avance-2-inicio-escritorio.png`, `docs/evidencias/avance-2-chat-web-390.png` y opcionalmente `docs/evidencias/progreso-web.png` (esta última muestra datos de una prueba, no valores universales). Incorporar un diagrama de arquitectura y, si hace falta, fragmento legible del modelo de datos. Se puede añadir QR si se genera y se verifica. Enlaces de GitHub solo si los repositorios están publicados y sus URL se han confirmado; Figma está enlazado desde `neurotalk-app/README.md`.
7. **Comparación con cronograma.** Tabla con columnas «Actividad prometida en Avance 1 / Estado verificable al Avance 2 / Evidencia o diferencia». Incluir entorno, interfaces, PostgreSQL, API, autenticación, catálogo, chat simulado, pruebas y documentación como implementados según sus registros; historial/indicadores básicos como adelanto parcial sobre lo programado; IA generativa y feedback como pendientes conforme al plan; móvil como cambio de prioridad a web. No presentar una cifra de avance global arbitraria; si se estima, definir metodología.
8. **Pruebas preliminares y correcciones.** Los registros citan 33 pruebas backend, 14 unitarias frontend y dos E2E web en 1366×900 y 390×844, además de typecheck y compilaciones. Comprobar si esas cifras siguen vigentes y especificar que proceden de ejecuciones registradas; no convertir ventana estrecha en prueba Android. Explicar casos relevantes: registro/login, persistencia, permisos por propietario, límites, envío y reintento, pausa/reanudación, cierre, navegación, formularios y errores de red. Describir ajustes documentados (rutas web, validación y manejo de desconexión). **No afirmar pruebas con usuarios ni retroalimentación del profesor** si no han sucedido; indicarlas como pendientes.
9. **Documentación técnica parcial.** Resumir responsabilidades de módulos frontend (`auth`, `home`, `scenarios`, `practices`, `progress`, `profile`) y backend (`auth`, `scenarios`, `practices`, `conversation`), flujo REST y estados de práctica; referenciar el manual y el contrato API existentes. Añadir un miniguía de uso, no copiar el manual entero.
10. **Limitaciones, riesgos y fase final.** Pendientes: proveedor IA sujeto a autorización/presupuesto, feedback no diagnóstico y su validación, mejoras de estadísticas, correo, privacidad/consentimientos, accesibilidad, auditoría de dependencias, despliegue público de extremo a extremo y cookies/CORS entre dominios, y validación móvil si se reincorpora. Proponer responsables, recursos y tiempos estimados **por confirmar con Ángel**, sin fingir que esos trabajos ya están terminados.
11. **Conclusión y anexos.** Sintetizar qué quedó demostrable y qué falta. Anexar fuentes, comandos o capturas solo si facilitan la revisión.

## Bloque de acceso sugerido para el profesor

> **Prototipo web:** https://neurotalk.vercel.app/  
> **Propósito de la prueba:** recorrer una práctica conversacional de texto con respuestas simuladas. Utilice exclusivamente datos ficticios; no comparta información sensible.
>
> **Recorrido recomendado (aprox. 5 minutos):** (1) Cree una cuenta ficticia e inicie sesión. (2) Abra **Practicar** y seleccione **Entrevista de trabajo**. (3) Elija una dificultad e inicie la práctica. (4) Envíe algunos mensajes; pause y reanude. (5) Finalice y consulte el resultado, historial y progreso.
>
> **Alcance:** las respuestas son guiones simulados; todavía no se usa un modelo generativo ni se emite retroalimentación personalizada.

**Condición importante:** una consulta a la URL confirmó que la página responde y presenta «NeuroTalk», **pero no acredita** registro/login, API, base de datos, cookies ni recorrido completo desde Internet. Antes de afirmar en el documento que el profesor puede ejecutar todo el guion, probar el enlace desde ventana privada u otro dispositivo con una cuenta ficticia y registrar resultados (fecha, navegador, pasos y errores). Si no pasa, ajustar el texto a lo realmente accesible y resolver el bloqueo antes de invitar a probar. La documentación registra además alertas de seguridad de dependencias y despliegue entre dominios pendiente de validación: no etiquetar como producción segura.

## Reglas editoriales de veracidad

- Usar **«web en navegador»**, no «APK» ni «app Android probada». El uso de Expo/React Native no acredita validación nativa.
- Usar **«respuestas simuladas mediante guiones»**, no «IA generativa integrada». No requiere clave OpenAI.
- Métricas de resultado/progreso = uso y tiempo, **no puntuaciones de comunicación ni porcentajes de mejora**. La pantalla de resultado no genera fortalezas personalizadas.
- Separar «esquema implementado», «migraciones aplicadas», «despliegue configurado» y «servicio público verificado»; son hechos diferentes. El endpoint de salud únicamente indica que Express responde.
- No deducir evaluación con usuarios de las pruebas automatizadas. No insertar capturas de mockups del Avance 1 como evidencia del funcionamiento actual.
- No incluir credenciales de demostración reutilizables, datos personales, `.env`, tokens ni capturas con información sensible.
- Priorizar texto conciso, una tabla de cronograma, una tabla de pruebas, un diagrama legible y pocas capturas. El enlace público y la guía sirven como evidencia principal **solo tras verificar el recorrido**.

## Información pendiente que debes solicitar al responsable

- Fecha de entrega, unidad y formato solicitado por el profesor (PDF/Word, extensión y formato de portada).
- Resultado de la prueba pública completa en `https://neurotalk.vercel.app/` y estado final de Render/Vercel, CORS y sesión entre dominios.
- Enlaces públicos definitivos de los repositorios, si desea compartirlos.
- Si hubo evaluación de usuarios/feedback real, qué evidencias existen y qué correcciones concretas se aplicaron.
- Tiempo disponible y presupuesto/autorización para IA y despliegue de la fase final.

Si faltan estas respuestas, deja marcadores claramente identificados como **[PENDIENTE DE CONFIRMAR]**, en vez de inventar información.
