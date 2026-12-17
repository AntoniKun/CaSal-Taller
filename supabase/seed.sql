-- CaSal Taller · Datos ficticios para el proyecto de demostración.
-- Nada de aquí corresponde a personas, clientes, tarifas ni cantidades reales.
--
-- Las tres cuentas se crean con una contraseña aleatoria que nadie conoce.
-- Para entrar con ellas, asígnales una contraseña desde el panel de Supabase
-- (Authentication > Users) y guárdala fuera del repositorio.

-- Cuentas de demostración ----------------------------------------------

with cuentas (id, email) as (
  values
    ('11111111-1111-4111-8111-111111111111'::uuid, 'rosa.demo@casal.test'),
    ('22222222-2222-4222-8222-222222222222'::uuid, 'jorge.demo@casal.test'),
    ('33333333-3333-4333-8333-333333333333'::uuid, 'ana.demo@casal.test')
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
       extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}', '{}', now(), now(),
       '', '', '', ''
  from cuentas;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
  from auth.users u
 where u.email like '%.demo@casal.test';

-- Personas ---------------------------------------------------------------

insert into public.personas (id, nombre, rol) values
  ('11111111-1111-4111-8111-111111111111', 'Rosa', 'registra'),
  ('22222222-2222-4222-8222-222222222222', 'Jorge', 'registra'),
  ('33333333-3333-4333-8333-333333333333', 'Ana', 'revisa');

-- Catálogos ----------------------------------------------------------------

insert into public.clientes (id, nombre, predeterminado, creado_por) values
  ('c0000000-0000-4000-8000-000000000001', 'Cliente Demo', true, '33333333-3333-4333-8333-333333333333');

insert into public.modelos (nombre, tarifa_habitual, cliente_id, creado_por)
select m.nombre, m.tarifa, 'c0000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333'
  from (values
    ('Cargo', 2.50),
    ('Jogger', 2.20),
    ('Clásico', 2.80),
    ('Pitillo', 2.40),
    ('Bermuda', 1.90)
  ) as m (nombre, tarifa);

insert into public.categorias_gasto (ambito, nombre, orden, creado_por)
select c.ambito, c.nombre, c.orden, '33333333-3333-4333-8333-333333333333'
  from (values
    ('taller', 'Comida', 1),
    ('taller', 'Hilos', 2),
    ('taller', 'Agujas', 3),
    ('taller', 'Remalle', 4),
    ('taller', 'Transporte', 5),
    ('taller', 'Mantenimiento', 6),
    ('taller', 'Otro', 99),
    ('casa', 'Luz', 1),
    ('casa', 'Agua', 2),
    ('casa', 'Gas', 3),
    ('casa', 'Otro', 99)
  ) as c (ambito, nombre, orden);

-- Registros de ejemplo (relativos a hoy) ----------------------------------

insert into public.lotes (cliente_id, modelo_id, cantidad, tarifa, fecha_recojo, fecha_entrega, estado, creado_por)
select 'c0000000-0000-4000-8000-000000000001', m.id, l.cantidad, m.tarifa_habitual,
       public.hoy_lima() - l.dias_recojo,
       case when l.dias_entrega is null then null else public.hoy_lima() - l.dias_entrega end,
       l.estado, l.persona
  from (values
    ('Cargo',   60, 9, 6,    'entregado',  '11111111-1111-4111-8111-111111111111'::uuid),
    ('Jogger',  45, 8, 6,    'entregado',  '22222222-2222-4222-8222-222222222222'::uuid),
    ('Clásico', 70, 3, null, 'en_proceso', '11111111-1111-4111-8111-111111111111'::uuid),
    ('Pitillo', 50, 1, null, 'en_proceso', '22222222-2222-4222-8222-222222222222'::uuid)
  ) as l (modelo, cantidad, dias_recojo, dias_entrega, estado, persona)
  join public.modelos m on m.nombre = l.modelo;

insert into public.gastos (fecha, categoria_id, monto, nota, creado_por)
select public.hoy_lima() - g.dias, c.id, g.monto, g.nota, g.persona
  from (values
    ('taller', 'Hilos',      2, 18.50, null,          '11111111-1111-4111-8111-111111111111'::uuid),
    ('taller', 'Transporte', 6,  7.00, 'Ida',         '22222222-2222-4222-8222-222222222222'::uuid),
    ('taller', 'Transporte', 6,  8.50, 'Vuelta',      '22222222-2222-4222-8222-222222222222'::uuid),
    ('casa',   'Agua',       4, 35.00, null,          '11111111-1111-4111-8111-111111111111'::uuid)
  ) as g (ambito, categoria, dias, monto, nota, persona)
  join public.categorias_gasto c on c.ambito = g.ambito and c.nombre = g.categoria;
