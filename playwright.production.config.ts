import { defineConfig } from "@playwright/test";

/**
 * Verificación contra el despliegue real. No arranca servidores locales.
 * Solo se ejecuta con `E2E_PRODUCTION=1` y autorización del responsable.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: /production(\.diagnose)?\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: {
    baseURL: "https://neurotalk.vercel.app",
    browserName: "chromium",
    channel: "msedge",
    headless: true,
    viewport: { width: 1366, height: 900 },
    trace: "off",
    video: "off",
    screenshot: "only-on-failure",
  },
});
