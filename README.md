<div align="center">

# NeuroTalk

**Simulador inteligente para practicar la comunicación en distintos escenarios.**

<img src="https://img.shields.io/badge/Beta%20web-2F855A?style=flat-square" alt="Beta web">
<img src="https://img.shields.io/badge/React%20Native-087EA4?style=flat-square&logo=react&logoColor=white" alt="React Native">
<img src="https://img.shields.io/badge/Expo-303030?style=flat-square&logo=expo&logoColor=white" alt="Expo">
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini">

[Demo web](https://neurotalk.vercel.app) · [Backend](https://github.com/AILC03/NeuroTalkAPI) · [Funciones](#funcionalidades) · [Instalación](#ejecutar)

</div>

---

## Acerca del proyecto

NeuroTalk es un proyecto académico de Ingeniería en Sistemas Computacionales orientado a practicar la comunicación mediante escenarios conversacionales. La aplicación permite configurar prácticas, conversar con un personaje generado por IA y recibir retroalimentación basada en la sesión.

> [!IMPORTANT]
> Beta académica web: los recorridos principales fueron verificados el 30/11/2026, con observaciones. No es un producto listo para distribución general; Android no ha sido validado.

## Funcionalidades

| Módulo | Alcance de la beta |
| --- | --- |
| Acceso | Registro, inicio de sesión y consentimientos |
| Escenarios | Biblioteca, búsqueda y configuración de dificultad |
| Prácticas | Chat con Gemini, pausa, reanudación y cierre |
| Retroalimentación | Fortalezas y aspectos por practicar, basados en evidencia |
| Actividad | Historial y estadísticas descriptivas |
| Cuenta | Perfil, recuperación, verificación de correo y eliminación |

## Arquitectura

```mermaid
flowchart LR
  A[Expo Web / Vercel] -->|REST| B[API Express / Render]
  B --> C[(PostgreSQL / Supabase)]
  B --> D[Gemini]
  B --> E[Brevo]
```

## Documentación

La API y la documentación técnica principal están en [NeuroTalkAPI](https://github.com/AILC03/NeuroTalkAPI). Consulta también la [validación de la beta](specs/001-beta-web-integration/validacion.md) y el [registro de desarrollo](docs/registro-desarrollo.md).

Referencia visual: [mockups de Figma](https://www.figma.com/design/P7wjpTYJINhpmZRa1KscxP/Untitled?node-id=0-1), revisados en navegador. Se conservan verde/crema, tarjetas y jerarquía móvil; en escritorio se adapta a navegación lateral. No se afirma coincidencia pixel-perfect ni se copian cifras/feedback de ejemplo como datos reales.

- [Mapa de carpetas](src/README.md)
- [Registro de desarrollo y comprobaciones](docs/registro-desarrollo.md)
- [Manual de usuario y guía para probar el prototipo](docs/manual-usuario.md)
- [Revisión de seguridad de dependencias](docs/seguridad-dependencias.md)
- [Preparación y criterios del Avance 2 web](docs/avance-2-web.md)

## Ejecutar

```powershell
npm ci
# Revisar .env.example: EXPO_PUBLIC_API_URL apunta al backend, nunca a PostgreSQL.
npm run web
```

Web usa localhost y CLIENT_ORIGINS debe coincidir con el puerto de Expo. Ver [la guía local del backend](https://github.com/AILC03/NeuroTalkAPI/blob/main/docs/desarrollo-local.md) para autenticación y cookies. El código compartido para móvil se conserva para una etapa futura, sin validación ni instalación nativa aprobada.

Según el [registro del 30/11](docs/registro-desarrollo.md), se verificaron typecheck, exportación web, 59 pruebas unitarias y 9 E2E locales por suite. Las pruebas de navegador a 390 px **no son pruebas Android**. La auditoría de esa fecha mantenía 3 alertas altas y 4 moderadas transitivas; consulta el informe de seguridad antes de distribuir.

```powershell
npm run typecheck
npm test
npm run build:web
```

### Pruebas E2E web

`npm run test:e2e:web` y `npm run test:e2e:session` arrancan el backend aislado y Expo Web.
El backend **se niega a iniciar** sin una base local dedicada con sufijo `_test`; no usa la
base de desarrollo ni Supabase.

```powershell
# La contraseña vive en el contenedor; no se versiona ni se escribe en .env.
$pw = ((docker inspect neurotalk-test-db --format '{{range .Config.Env}}{{println .}}{{end}}') |
  Where-Object { $_ -like 'POSTGRES_PASSWORD=*' }) -replace '^POSTGRES_PASSWORD=',''
$env:TEST_DATABASE_URL = "postgresql://neurotalk:$([uri]::EscapeDataString($pw.Trim()))@127.0.0.1:55432/neurotalk_test"
npm run test:e2e:web
npm run test:e2e:session
```

Cada comando levanta su propio backend: el límite de autenticación (30 por IP cada 15
minutos) puede hacer fallar una corrida combinada de ambas suites. Detalle y límites en
[docs/pruebas-web.md](docs/pruebas-web.md).

El contenedor `neurotalk-test-db` (imagen `postgres:18-alpine`, puerto `55432`) debe estar
iniciado: `docker start neurotalk-test-db`. Las migraciones se aplican una vez con
`npm run db:migrate:test` desde `neurotalk-api` y la misma variable.

Guiones actuales: `e2e/web.spec.ts` (recorrido general) y `e2e/session.spec.ts` (dos
pestañas, enlaces públicos y sesión compartida). Los E2E usan Edge headless, un worker,
1366×900 y 390×844. **No son pruebas Android.** El backend E2E corre en modo `SIMULATED`:
no consume cuota de Gemini ni envía correos reales.

## Pantallas del prototipo anterior (Avance 2)

- Registro e inicio de sesión.
- Inicio y perfil básico, cerrar sesión/eliminar cuenta.
- Biblioteca y detalle de escenarios; búsqueda.
- Configuración de dificultad y contexto opcional.
- Lista mínima de hasta cinco prácticas pendientes.
- Chat con modo simulado visible, estado de envío/reintento y aviso desde el mensaje 25.
- Pausa, reanudación y resultado básico, sin retroalimentación inventada.
- Confirmaciones de borrado y estados vacíos/carga/error.

En el Avance 2, la agregación de indicadores vivía en el cliente. La beta posterior incorpora estadísticas, correo y feedback mediante la API. Nunca se muestran porcentajes de supuesta mejora comunicativa.

## Integración y configuración

- API REST `/api/v1` de Express en Render.
- Web exportada desde Expo a Vercel; Android mediante Expo en desarrollo y distribución de prueba por definir.
- Access token en memoria; refresh seguro según plataforma (ver ADR de autenticación en backend).
- Solo URL pública de backend en configuración cliente. Nunca DATABASE_URL, JWT secrets ni OPENAI_API_KEY.
- IDs de idempotencia conservados al reintentar; servidor autoritativo para límites/tiempo/estado.
- No asumir que cerrar una app notifica al servidor ni que un fallo HTTP significa que el mensaje no fue guardado.

## Despliegue web en Vercel

Vercel debe construir el proyecto como sitio estático:

- Framework preset: **Other**
- Build command: `npm run build:web`
- Output directory: `dist`
- Install command: `npm ci`

La configuración `vercel.json` fija esas opciones y evita un despliegue como aplicación Node o archivo binario.

En **Settings > Environment Variables** define, al menos para Production:

```text
EXPO_PUBLIC_API_URL=https://TU-BACKEND.onrender.com/api/v1
```

Después añade en el servicio del backend:

```text
CLIENT_ORIGINS=https://TU-SITIO.vercel.app
```

Ambos valores deben ser HTTPS y usar el dominio exacto. `CLIENT_ORIGINS` admite una lista separada por comas y no acepta `*` ni rutas, por ejemplo:

```text
CLIENT_ORIGINS=https://TU-SITIO.vercel.app,https://OTRO-DOMINIO.example
```

Esta variable pública del frontend solo puede contener la URL del backend. Nunca incluyas `DATABASE_URL`, `JWT_ACCESS_SECRET`, contraseñas ni cookies. Después de cambiar `EXPO_PUBLIC_API_URL`, usa **Deployments > Redeploy** para generar una exportación nueva; modificar la variable sin redesplegar deja el bundle anterior.

Antes de probar el inicio de sesión:

1. Abre `https://TU-BACKEND.onrender.com/api/v1/health`; debe responder `status: ok`.
2. Comprueba en DevTools > Network que las solicitudes usan `https://TU-BACKEND.onrender.com/api/v1`, no `127.0.0.1` ni `localhost`.
3. Comprueba que el origen mostrado por Vercel coincide exactamente con `CLIENT_ORIGINS`.

Un mensaje “No se pudo conectar con NeuroTalk” puede indicar backend detenido, URL construida incorrectamente, red bloqueada o un problema HTTPS/CORS. Una respuesta `403 ORIGIN_NOT_ALLOWED` indica que falta el dominio de Vercel en `CLIENT_ORIGINS`. La restauración de sesión entre Render y Vercel se verificó en Edge headless el 30/11/2026 tras corregir la configuración de cookies; no implica compatibilidad con todos los navegadores. Consulta el registro de desarrollo.

## Estructura actual

```text
App.tsx               composición y navegación interna
src/navigation/       rutas tipadas
src/features/         auth, home, scenarios, practices, progress, profile
src/components/       controles accesibles reutilizables
src/lib/              HTTP, autenticación y configuración
src/theme/            estilos derivados de Figma
src/hooks/            carga de recursos
tests/                lógica pura de actividad y formato
```

Cada carpeta de código propio en src tiene README. Las pantallas usan rutas hash (`#/inicio`, `#/practicar`, `#/practicas/<id>`); Atrás/Adelante y recarga conservan la ruta con sesión válida. No hay datos personales ni tokens en esas direcciones. Cerrar una pestaña no garantiza pausa inmediata; el backend aplica inactividad a 15 minutos. La interfaz distingue respuestas simuladas y muestra el estado del feedback cuando no está disponible.
