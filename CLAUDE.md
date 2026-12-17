# CLAUDE.md

Este archivo es público, igual que el repositorio.

## Reglas

- Responde y documenta en español claro y breve.
- Solo datos ficticios: ningún nombre real de personas o empresas, ni tarifas, cantidades o fechas reales.
- Ninguna clave en el código. Las variables van en `.env.local` (ignorado); `.env.example` solo lleva los nombres.
- Nada se borra: las tablas no tienen regla de borrado; se anula con `anulado_en`, `anulado_por` y `motivo_anulacion`.
- Toda tabla nueva lleva campos de auditoría, triggers (`a_auditoria`, `zz_historial`, `no_borrar`) y reglas de acceso por fila.
- Montos en soles (`numeric(10,2)`), calculados en céntimos en `src/logica/dinero.ts`. Fechas en hora de Lima (`America/Lima`). Semana de lunes a domingo.
- Cada migración nueva se aplica en Supabase y se guarda en `supabase/migrations/` con la versión que Supabase registró.

## Comandos

- `npm run dev`, `npm test`, `npm run lint`, `npm run build`.
- Antes de cada commit: `npx tsc -b`, `npm run lint` y `npm test` sin errores.

## Estructura

- `src/app` rutas, proveedores (sesión, datos compartidos con tiempo real, avisos) y contextos.
- `src/pantallas` una pantalla por archivo, más `pantallas.test.tsx`, que las dibuja con datos ficticios.
- `src/componentes` piezas reutilizables (`Marco`, `ElegirModelo`, `ElegirLotes`, `Anular`).
- `src/datos` cliente de Supabase, consultas y tipos.
- `src/logica` funciones puras con pruebas (montos, fechas, semana, mensaje de WhatsApp, duplicados, CSV, historial).
- `supabase/migrations` esquema, reglas de acceso y funciones (`entregar_lotes`, `registrar_cobro`, `anular_cobro`).
- `supabase/seed.sql` datos ficticios. `supabase/tests/reglas_acceso.sql` pruebas de permisos.

## Paleta

Chocolate `#482F29`, terracota `#BF6047`, arena `#DDB58D`, lino `#F7EDDF`.
