# Pruebas web (E2E)

Documento de la suite Playwright del cliente. **No sustituye** a `docs/registro-desarrollo.md`,
que guarda los resultados fechados de cada corrida.

## Entorno aislado obligatorio

El backend de pruebas (`neurotalk-api/scripts/start-e2e.ts`) rechaza iniciar si:

1. falta `TEST_DATABASE_URL`;
2. la base no termina en `_test`;
3. el host no es local (`localhost`, `127.0.0.1`, `[::1]`);
4. la base coincide con la de desarrollo (`DATABASE_URL`).

Comprobado el 30/11/2026: los tres primeros casos detienen el arranque con mensaje
explícito y sin conectar a ninguna base.

El backend E2E corre con `CONVERSATION_PROVIDER=SIMULATED`, `NODE_ENV=test`, puerto 3018
y `CLIENT_ORIGINS=http://localhost:8088`. **No consume cuota de Gemini ni envía correos.**

## Contenedor de pruebas

`neurotalk-test-db` (imagen `postgres:18-alpine`, puerto `55432`, base `neurotalk_test`,
usuario `neurotalk`). La contraseña vive en el contenedor y **no** se versiona.

```powershell
docker start neurotalk-test-db
$pw = ((docker inspect neurotalk-test-db --format '{{range .Config.Env}}{{println .}}{{end}}') |
  Where-Object { $_ -like 'POSTGRES_PASSWORD=*' }) -replace '^POSTGRES_PASSWORD=',''
$env:TEST_DATABASE_URL = "postgresql://neurotalk:$([uri]::EscapeDataString($pw.Trim()))@127.0.0.1:55432/neurotalk_test"
```

Aplicar migraciones a esa base (desde `neurotalk-api`, misma variable):

```powershell
npm run db:migrate:test
```

## Ejecución

```powershell
npm run test:e2e:web                  # recorrido general
npm run test:e2e:session              # sesión, enlaces y dos pestañas
npm run test:e2e:a11y                 # teclado, errores por campo y desbordamiento
```

Cada comando arranca su propio backend. **No encadenar ambas suites en un solo proceso**:
el backend limita las rutas de autenticación a 30 solicitudes por IP cada 15 minutos y una
corrida combinada puede recibir `RATE_LIMITED` al registrar cuentas ficticias. Si se ejecuta
`npm run test:e2e` con todas las suites, ese límite puede hacer fallar el alta; no es un
defecto del cliente. La limpieza tolera el 429 y deja constancia, sin borrar la cuenta.

Playwright arranca el backend aislado y Expo Web (puerto 8088), usa Edge headless, un solo
worker y viewport 1366×900. La suite estrecha cambia a 390×844: **es un navegador estrecho,
no una prueba Android**.

## Suites

| Archivo | Cubre |
| --- | --- |
| `e2e/web.spec.ts` | Recorrido general: registro con consentimientos, acceso, escenario, conversación, pausa, recarga, cierre, resultado, historial, borrado y cuenta. También formulario y búsqueda en ancho estrecho. |
| `e2e/session.spec.ts` | Dos pestañas del mismo contexto: recarga simultánea, cierre remoto, enlaces ambiguos, token inválido y enlace público con sesión activa. |
| `e2e/accessibility.spec.ts` | Registro con teclado (incluido Espacio en las casillas), errores por campo con `aria-invalid`, avisos textuales, chat operable con teclado y ausencia de desbordamiento horizontal a 390 y 1366 px. |
| `e2e/support.ts` | Alta, acceso y limpieza de cuentas ficticias (`*@example.test`). |

Cada caso elimina su cuenta en `finally`; si el registro no llegó a completarse, la
limpieza tolera el 401.

## Límites

- No prueba cookies entre Vercel y Render, ni el servicio desplegado.
- No prueba Android ni herramientas nativas.
- No valida Gemini, Brevo ni cuotas reales.
- Una captura de pantalla puede contener datos ficticios; nunca tokens ni contraseñas.
