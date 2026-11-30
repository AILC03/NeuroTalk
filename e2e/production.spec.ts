import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

/**
 * Verificación del despliegue publicado con una cuenta ficticia creada y eliminada en
 * la misma ejecución. No registra tokens, cookies ni contenido de conversación: de la
 * cookie solo se comparan sus atributos.
 *
 * Estas dos pruebas FALLAN a propósito mientras el entorno publicado no cumpla los
 * requisitos (ver `docs/evidencias/2026-11-30-beta-web-produccion.md`):
 *   1. Render devuelve `httponly; samesite=lax` sin `Secure`.
 *   2. El navegador descarta la cookie entre vercel.app y onrender.com.
 *
 * Ejecutar solo con autorización del responsable:
 *   $env:E2E_PRODUCTION = "1"; npx playwright test -c playwright.production.config.ts
 */
const apiBase = "https://neurotalkapi.onrender.com/api/v1";
const origin = "https://neurotalk.vercel.app";
const password = "Beta-Produccion-2026!";
const displayName = "Beta Check";
const secure = { Origin: origin, "X-CSRF-Token": "1" };

async function createAccount(request: import("@playwright/test").APIRequestContext) {
  const email = `beta-check-${randomUUID()}@example.test`;
  const registration = await request.post(`${apiBase}/auth/register`, {
    headers: secure,
    data: { displayName, email, password, acceptances: { privacyNotice: true, aiProcessing: true, adultDeclaration: true } },
  });
  expect(registration.status()).toBe(201);
  return email;
}

async function removeAccount(request: import("@playwright/test").APIRequestContext, email: string) {
  const login = await request.post(`${apiBase}/auth/login`, { headers: secure, data: { email, password, platform: "web" } });
  if (!login.ok()) return;
  const credentials = await login.json();
  const removed = await request.delete(`${apiBase}/users/me`, { headers: { Authorization: `Bearer ${credentials.accessToken}` }, data: { password } });
  expect(removed.status()).toBe(204);
}

test.describe("despliegue publicado", () => {
  test.skip(!process.env.E2E_PRODUCTION, "Requiere E2E_PRODUCTION=1 y autorización del responsable.");

  test("el backend público emite la cookie con HttpOnly, Secure y SameSite=None", async ({ request }) => {
    const email = await createAccount(request);
    try {
      const login = await request.post(`${apiBase}/auth/login`, { headers: secure, data: { email, password, platform: "web" } });
      expect(login.status()).toBe(200);
      const body = await login.json();
      expect(typeof body.accessToken).toBe("string");
      expect(body.refreshToken, "el refresh web no debe viajar en el cuerpo").toBeUndefined();
      const headers = await login.headers();
      // Solo atributos: el valor de la cookie no debe aparecer en la salida de pruebas.
      const [value, ...attributes] = (headers["set-cookie"] ?? "").split(";");
      expect(value).toContain("neurotalk_refresh=");
      const flags = attributes.join(";").trim().toLowerCase();
      expect(flags).toContain("path=/api/v1/auth");
      expect(flags).toContain("httponly");
      expect(flags).toContain("samesite=none");
      expect(flags).toContain("secure");
    } finally { await removeAccount(request, email); }
  });

  test("la sesión se restaura al recargar el sitio publicado", async ({ page, request }) => {
    const email = await createAccount(request);
    try {
      await page.goto("/");
      await page.getByRole("textbox", { name: "Correo electrónico", exact: true }).fill(email);
      await page.getByLabel("Contraseña", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Hola, Beta" })).toBeVisible({ timeout: 60_000 });
      await page.reload();
      await expect(page.getByRole("heading", { name: "Hola, Beta" })).toBeVisible({ timeout: 45_000 });
    } finally { await removeAccount(request, email); }
  });

  test("una práctica de Gemini terminada ofrece solicitar retroalimentación", async ({ page, request }) => {
    const email = await createAccount(request);
    try {
      const login = await request.post(`${apiBase}/auth/login`, { headers: secure, data: { email, password, platform: "web" } });
      expect(login.ok()).toBeTruthy();
      const { accessToken } = await login.json();
      const scenarios = await request.get(`${apiBase}/scenarios`, { headers: { Authorization: `Bearer ${accessToken}` } });
      const scenario = (await scenarios.json()).items[0];
      const created = await request.post(`${apiBase}/practices`, {
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        data: { clientRequestId: randomUUID(), scenarioId: scenario.id, difficulty: "EASY", customContext: {} },
      });
      expect(created.status()).toBe(201);
      const practice = await created.json();
      expect(practice.provider).toBe("GEMINI");
      const finished = await request.post(`${apiBase}/practices/${practice.id}/finish`, { headers: { Authorization: `Bearer ${accessToken}` } });
      expect(finished.ok()).toBeTruthy();
      expect((await finished.json()).feedbackStatus).toBe("NOT_AVAILABLE");

      await page.goto("/");
      await page.getByRole("textbox", { name: "Correo electrónico", exact: true }).fill(email);
      await page.getByLabel("Contraseña", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Hola, Beta" })).toBeVisible({ timeout: 60_000 });
      await page.goto(`/#/practicas/${practice.id}/resultado`);
      await expect(page.getByRole("button", { name: "Solicitar retroalimentación", exact: true })).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(/se realizó con el simulador/)).toHaveCount(0);
    } finally { await removeAccount(request, email); }
  });
});
