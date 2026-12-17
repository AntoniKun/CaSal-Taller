# CaSal · Taller

App web instalable (PWA) para un taller familiar de confección. Reemplaza la libreta donde se anota lo producido: lotes, cobros, gastos del mes (taller y casa por separado), mensaje de entrega para WhatsApp y resumen semanal.

> Todos los datos de este repositorio son ficticios.

**Publicada en:** https://casal-taller.pages.dev (Cloudflare Pages, conectada a la base de demostración; se actualiza sola con cada push a `main`).

## Qué hace

| Pantalla | Para qué |
| --- | --- |
| **Inicio** | Prendas e importe de la semana, lo último que registró cada uno y los lotes en proceso. |
| **Nuevo lote** | Modelo (primero los más usados), cantidad y tarifa sugerida. Avisa si el mismo lote ya se registró ese día. |
| **Lotes** | Lista por semana con su estado: en proceso, entregado o cobrado. Se corrige o se anula. |
| **Entregar** | Marca los lotes terminados y arma el mensaje con formato de WhatsApp. Para clientes que fijan el precio al pagar, el mensaje va solo con modelo y cantidad. |
| **Cobro** | Registra lo que se cobró de verdad, qué lotes cubre, cómo pagaron (Yape por defecto) y la diferencia con lo calculado. Los lotes se eligen todos, entre dos fechas o uno por uno. |
| **Armar lista** | Desde Cobro: junta varias entregas en un mensaje, por fecha, por modelo o ambos, para cuando la clienta pide la lista antes de pagar. No registra nada. |
| **Gastos** | Gastos del mes con totales del taller y de la casa por separado. |
| **Revisión** | Historial de cambios, listas editables (modelos, categorías, clientes, personas) y exportación a CSV. |

Lo que registra un celular aparece en el otro al momento. Nada se borra: lo anulado queda en el historial.

## Tecnología

- React, Vite y TypeScript, como PWA (`vite-plugin-pwa`).
- Supabase: PostgreSQL, inicio de sesión con correo y contraseña, reglas de acceso por fila en todas las tablas y tiempo real.
- Publicación prevista en Cloudflare Pages.

## Cómo correrla

```bash
npm install
cp .env.example .env.local   # completa la URL y la clave pública de tu proyecto de Supabase
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo. Con `-- --host` se abre desde el celular en la misma red wifi. En `/demo` se ven las pantallas con datos ficticios, sin iniciar sesión (solo en desarrollo). |
| `npm test` | Pruebas de la lógica y de cada pantalla. |
| `npm run lint` | Revisión de código (oxlint). |
| `npm run build` | Versión para publicar en `dist/`. |

### Base de datos

1. Aplica en orden los archivos de `supabase/migrations/`.
2. Carga `supabase/seed.sql` para tener datos ficticios. Las cuentas de demostración se crean con contraseñas aleatorias; asígnales una desde el panel de Supabase.
3. `supabase/tests/reglas_acceso.sql` comprueba las reglas de acceso de cada rol. Al terminar deshace todo.

## Roles

| Rol | Puede |
| --- | --- |
| `registra` | Ver todo menos el historial, registrar lotes, gastos y cobros, y corregir o anular lo suyo. |
| `revisa` | Todo lo anterior, corregir o restaurar cualquier registro, ver el historial y editar las listas. |

Nadie puede borrar. El estado de un lote solo cambia con Entregar o Cobro (o lo corrige quien revisa).

## Licencia

[MIT](LICENSE)
