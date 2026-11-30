import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { cleanup, registerAndLogin, signUp, logIn } from "./support";

test("recarga simultánea en dos pestañas conserva la sesión con cookie compartida", async ({ page, context }, testInfo) => {
  const email = `web-session-${randomUUID()}@example.test`;
  try {
    await registerAndLogin(page, email);
    const second = await context.newPage();
    await second.goto("/");
    // La segunda pestaña no tiene access en memoria: lo obtiene renovando la cookie.
    await expect(second.getByRole("heading", { name: "Hola, Usuario" })).toBeVisible();

    // Ambas renuevan a la vez; sin coordinación, una recibiría 401 por rotación.
    await Promise.all([page.reload(), second.reload()]);
    await expect(page.getByRole("heading", { name: "Hola, Usuario" })).toBeVisible();
    await expect(second.getByRole("heading", { name: "Hola, Usuario" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Iniciar sesión", exact: true })).toHaveCount(0);
    await second.close();
    await page.screenshot({ path: testInfo.outputPath("sesion-dos-pestanas.png") });
  } finally { await cleanup(page.request, email); }
});

test("cerrar sesión en una pestaña limpia la otra sin exponer credenciales", async ({ page, context }) => {
  const email = `web-session-${randomUUID()}@example.test`;
  try {
    await registerAndLogin(page, email);
    const second = await context.newPage();
    await second.goto("/");
    await expect(second.getByRole("heading", { name: "Hola, Usuario" })).toBeVisible();

    await page.getByRole("tab", { name: "Perfil", exact: true }).click();
    await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
    await expect(page.getByRole("button", { name: "Iniciar sesión", exact: true })).toBeVisible();

    // La otra pestaña recibe el aviso sin recibir tokens ni datos privados.
    await expect(second.getByText(/Se cerró la sesión desde otra pestaña/)).toBeVisible();
    await expect(second.getByRole("button", { name: "Iniciar sesión", exact: true })).toBeVisible();
    await expect(second.getByText("Hola, Usuario")).toHaveCount(0);
    await second.close();
  } finally { await cleanup(page.request, email); }
});

test("un enlace con dos acciones no consume ningún token y limpia la URL", async ({ page }) => {
  await page.goto("/?verify=token-ficticio-de-prueba&reset=otro-token-ficticio");
  await expect(page.getByRole("heading", { name: /Enlace no/ })).toBeVisible();
  await expect(page.getByText(/contiene dos acciones incompatibles/)).toBeVisible();
  await expect(page).toHaveURL(/^(?!.*(verify|reset)=)/);
  await page.getByRole("button", { name: "Ir al acceso", exact: true }).click();
  await expect(page.getByRole("button", { name: "Iniciar sesión", exact: true })).toBeVisible();
});

test("una verificación con token inválido muestra un mensaje neutral", async ({ page }) => {
  const email = `web-session-${randomUUID()}@example.test`;
  try {
    await signUp(page, email);
    await page.goto("/?verify=token-invalido-de-prueba-123456");
    await expect(page.getByRole("heading", { name: /Enlace no/ })).toBeVisible();
    await expect(page.getByText(/no es válido, ya se usó o caducó/)).toBeVisible();
    await expect(page).toHaveURL(/^(?!.*verify=)/);
  } finally { await cleanup(page.request, email); }
});

test("una sesión existente no impide abrir un enlace público", async ({ page, context }) => {
  const email = `web-session-${randomUUID()}@example.test`;
  try {
    await registerAndLogin(page, email);
    await page.goto("/?reset=token-ficticio-de-prueba-1234");
    await expect(page.getByRole("heading", { name: /Elige una nueva/ })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nueva contraseña", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/^(?!.*reset=)/);
    await context.pages()[0]!.goto("/");
    await expect(page.getByRole("heading", { name: "Hola, Usuario" })).toBeVisible();
  } finally { await cleanup(page.request, email); }
});
