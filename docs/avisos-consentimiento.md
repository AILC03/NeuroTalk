# Textos de consentimiento — versión `beta-1`

**Estado:** aprobados por el responsable el 30 de noviembre de 2026 como texto de
interfaz para la beta. **No constituyen asesoría ni aprobación legal.**

**Versión de política:** `beta-1`, la misma que registra el backend en
`UserConsent.policyVersion`. El cliente no envía una versión distinta.

## Casillas del registro

Se muestran tres casillas independientes, desmarcadas por defecto. El registro solo se
envía cuando las tres están marcadas; el backend vuelve a exigirlas.

| Campo del backend | Título visible | Texto |
| --- | --- | --- |
| `acceptances.privacyNotice` | Aviso de privacidad | «He leído y acepto el Aviso de privacidad de NeuroTalk, versión beta-1». |
| `acceptances.aiProcessing` | Procesamiento con IA | «Acepto que el contenido de mis prácticas se envíe a Google Gemini para generar respuestas y retroalimentación. Entiendo que pueden contener errores y no constituyen atención ni diagnóstico clínico». |
| `acceptances.adultDeclaration` | Mayoría de edad | «Declaro que tengo 18 años o más». |

## Advertencia de la beta

Se muestra de forma visible en el acceso y en el chat, junto al estado del proveedor:

> Práctica con datos ficticios. No compartas diagnósticos, información sensible ni
> datos de otras personas. Las respuestas pueden contener errores y no son una
> evaluación clínica.

## Revocación

- La revocación de `AI_PROCESSING` aplica solo a prácticas nuevas; no borra ni edita
  prácticas anteriores.
- No existe una acción de reaceptación en el backend; el cliente no la ofrece.
- El texto de confirmación debe decir explícitamente que la IA real dejará de usarse
  para prácticas nuevas y que el registro se conserva.

## Pendientes antes de la entrega final

1. Documento completo del Aviso de privacidad (responsable, datos tratados, finalidades,
   conservación, proveedores, derechos y contacto). Debe entregarlo o aprobarlo el
   responsable.
2. Confirmación de las condiciones vigentes del nivel gratuito de Google Gemini y de si
   el contenido puede usarse para mejorar sus productos.
3. Revisión de que los textos coinciden con lo que el backend registra y con lo que se
   muestra en la interfaz.

Mientras estos pendientes sigan abiertos, la interfaz no debe afirmar que el aviso
completo está disponible ni enlazar a un documento inexistente.
