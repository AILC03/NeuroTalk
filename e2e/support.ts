import { expect, type APIRequestContext, type Page } from "@playwright/test";

/** Cuenta ficticia de pruebas: nunca usar esta contraseña fuera del entorno _test. */
export const password = "Solo-E2E-Web-2026";
export const displayName = "Usuario Web";
export const api = "http://localhost:3018/api/v1";

export async function signUp(page: Page, email: string, name = displayName) {
  await page.goto("/");
  await page.getByRole("button", { name: "¿No tienes cuenta? Regístrate", exact: true }).click();
  await page.getByRole("textbox", { name: "Nombre para mostrar", exact: true }).fill(name);
  await page.getByRole("textbox", { name: "Correo electrónico", exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  for (const label of ["Aviso de privacidad (beta-1)", "Procesamiento con IA", "Mayoría de edad"]) {
    const checkbox = page.getByRole("checkbox", { name: label, exact: true });
    await checkbox.click();
    await expect(checkbox).toHaveAttribute("aria-checked", "true");
  }
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page.getByText(/Cuenta creada/)).toBeVisible();
}

export async function logIn(page: Page, email: string, options: { name?: string; enter?: boolean } = {}) {
  const name = options.name ?? displayName;
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  if (options.enter) await page.getByLabel("Contraseña", { exact: true }).press("Enter");
  else await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page.getByRole("heading", { name: `Hola, ${name.split(" ")[0]}` })).toBeVisible();
}

export async function registerAndLogin(page: Page, email: string, enter = false) {
  await signUp(page, email);
  await logIn(page, email, { enter });
}

/**
 * Elimina la cuenta ficticia; si ya no existe, no falla.
 * El backend limita las rutas de autenticación por IP, así que una corrida completa
 * puede agotar el cupo al limpiar: en ese caso no se elimina la cuenta y se registra.
 */
export async function cleanup(request: APIRequestContext, email: string) {
  const response = await request.post(`${api}/auth/login`, {
    headers: { Origin: "http://localhost:8088", "X-CSRF-Token": "1" },
    data: { email, password, platform: "web" },
  });
  if (response.status() === 401) return;
  if (response.status() === 429) { console.warn(`[e2e] límite de autenticación alcanzado; no se limpió ${email}`); return; }
  expect(response.ok()).toBeTruthy();
  const credentials = await response.json();
  const removed = await request.delete(`${api}/users/me`, { headers: { Authorization: `Bearer ${credentials.accessToken}` }, data: { password } });
  if (removed.status() === 429) { console.warn(`[e2e] límite de autenticación alcanzado al borrar ${email}`); return; }
  expect(removed.status()).toBe(204);
}
