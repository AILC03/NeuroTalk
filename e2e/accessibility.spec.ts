import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { cleanup, displayName, password, logIn, signUp } from "./support";

async function noHorizontalOverflow(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth <= root.clientWidth + 1;
  });
}

test("registro accesible: errores por campo, casillas con teclado y sin desbordamiento", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); // Navegador estrecho, NO Android.
  await page.goto("/");
  await page.getByRole("button", { name: "¿No tienes cuenta? Regístrate", exact: true }).click();

  // Cada campo es alcanzable con Tab y expone su etiqueta.
  await page.getByRole("textbox", { name: "Nombre para mostrar", exact: true }).focus();
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  expect(focused.length).toBeGreaterThan(0);

  // Error por campo tras intentar crear la cuenta sin datos válidos.
  await page.getByRole("textbox", { name: "Nombre para mostrar", exact: true }).fill("Prueba Accesible");
  await page.getByRole("textbox", { name: "Correo electrónico", exact: true }).fill("incorrecto");
  await page.getByLabel("Contraseña", { exact: true }).fill("corta");
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(page.getByText(/Escribe un correo válido/)).toBeVisible();
  await expect(page.getByText(/al menos 12 caracteres/)).toBeVisible();
  await expect(page.getByText(/debes aceptar el aviso de privacidad/)).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Correo electrónico", exact: true })).toHaveAttribute("aria-invalid", "true");

  // Las casillas se activan con teclado y anuncian su estado.
  for (const label of ["Aviso de privacidad (beta-1)", "Procesamiento con IA", "Mayoría de edad"]) {
    const checkbox = page.getByRole("checkbox", { name: label, exact: true });
    await checkbox.focus();
    await page.keyboard.press("Space");
    await expect(checkbox).toHaveAttribute("aria-checked", "true");
  }
  await expect.poll(() => noHorizontalOverflow(page)).toBe(true);
});

test("chat operable con teclado y sin desbordamiento en escritorio", async ({ page }) => {
  const email = `web-a11y-${randomUUID()}@example.test`;
  try {
    await page.setViewportSize({ width: 1366, height: 900 });
    await signUp(page, email);
    await logIn(page, email, { name: displayName });

    await page.getByRole("button", { name: "Ver Entrevista de trabajo", exact: true }).click();
    await page.getByRole("button", { name: "Configurar práctica", exact: true }).click();
    await page.getByRole("radio", { name: "Dificultad Fácil", exact: true }).click();
    await page.getByRole("button", { name: "Iniciar práctica", exact: true }).click();

    const text = "Mensaje escrito con teclado para la revisión de accesibilidad ficticia.";
    await page.getByRole("textbox", { name: "Escribe tu respuesta", exact: true }).focus();
    await page.keyboard.type(text, { delay: 1 });
    await expect(page.getByRole("textbox", { name: "Escribe tu respuesta", exact: true })).toHaveValue(text);

    const send = page.getByRole("button", { name: "Enviar mensaje", exact: true });
    await send.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(text, { exact: true })).toBeVisible();

    // El aviso de proveedor es textual, no depende solo del color.
    await expect(page.getByText(/^(Gemini|Simulada|Gemini con respaldo)$/).first()).toBeVisible();
    await expect.poll(() => noHorizontalOverflow(page)).toBe(true);
  } finally { await cleanup(page.request, email); }
});
