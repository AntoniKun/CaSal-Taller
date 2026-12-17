# CaSal · Taller

App web instalable (PWA) para un taller familiar de confección. Reemplaza la libreta donde se anota lo producido: lotes, cobros, gastos del mes (taller y casa por separado), mensaje de entrega para WhatsApp y resumen semanal.

> Estado: en construcción. Todos los datos de este repositorio son ficticios.

## Tecnología

- React, Vite y TypeScript, como PWA.
- Supabase: PostgreSQL, inicio de sesión con correo y contraseña, y reglas de acceso por fila en todas las tablas.
- Publicación en Cloudflare Pages.

## Principios

- Registrar un lote o un gasto en tres toques como máximo.
- Dos celulares registran sobre los mismos datos.
- Nada se borra: lo anulado queda en el historial con quién y cuándo lo cambió.
- Modelos, categorías, clientes y personas se editan desde la app.

## Licencia

[MIT](LICENSE)
