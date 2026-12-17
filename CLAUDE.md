# CLAUDE.md

Este archivo es público, igual que el repositorio.

## Reglas

- Responde y documenta en español claro y breve.
- Solo datos ficticios: ningún nombre real de personas o empresas, ni tarifas, cantidades o fechas reales.
- Ninguna clave en el código. Las variables van en `.env.local` (ignorado); `.env.example` solo lleva los nombres.
- Nada se borra: las tablas no tienen regla de borrado; se anula con `anulado_en`, `anulado_por` y `motivo_anulacion`.
- Toda tabla nueva lleva campos de auditoría y reglas de acceso por fila.
- Montos en soles (`numeric(10,2)`). Fechas en hora de Lima (`America/Lima`). Semana de lunes a domingo.

## Estructura

- `src/app` rutas, diseño general y sesión.
- `src/pantallas` una carpeta por pantalla.
- `src/componentes` piezas de interfaz reutilizables.
- `src/datos` cliente de Supabase, consultas y tipos generados.
- `src/logica` funciones puras con pruebas (importe, semana, mensaje de WhatsApp, CSV).
- `supabase/migrations` esquema y reglas de acceso en SQL.
- `supabase/seed.sql` datos ficticios.

## Paleta

Chocolate `#482F29`, terracota `#BF6047`, arena `#DDB58D`, lino `#F7EDDF`.
