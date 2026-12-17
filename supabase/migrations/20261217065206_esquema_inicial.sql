-- CaSal Taller · Esquema inicial
--
-- Reglas:
-- - Todas las tablas guardan quién creó y quién cambió cada registro (los triggers lo fijan).
-- - Nada se borra: no hay reglas de borrado y un trigger lo impide. Se anula con anulado_en.
-- - Cada cambio queda en la tabla historial.
-- - Roles: «registra» corrige lo suyo; «revisa» ve el historial y corrige todo.

-- ---------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------

create function public.hoy_lima()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Lima')::date
$$;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------

create table public.personas (
  id              uuid primary key references auth.users (id),
  nombre          text not null check (length(trim(nombre)) > 0),
  rol             text not null check (rol in ('registra', 'revisa')),
  activo          boolean not null default true,
  creado_por      uuid references public.personas (id),
  creado_en       timestamptz not null default now(),
  actualizado_por uuid references public.personas (id),
  actualizado_en  timestamptz
);

create table public.clientes (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null check (length(trim(nombre)) > 0),
  predeterminado  boolean not null default false,
  activo          boolean not null default true,
  creado_por      uuid references public.personas (id),
  creado_en       timestamptz not null default now(),
  actualizado_por uuid references public.personas (id),
  actualizado_en  timestamptz
);
create unique index clientes_nombre_unico on public.clientes (lower(nombre));
create unique index clientes_un_predeterminado on public.clientes (predeterminado) where predeterminado;

create table public.modelos (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null check (length(trim(nombre)) > 0),
  tarifa_habitual numeric(10, 2) not null check (tarifa_habitual >= 0),
  cliente_id      uuid references public.clientes (id),
  activo          boolean not null default true,
  creado_por      uuid references public.personas (id),
  creado_en       timestamptz not null default now(),
  actualizado_por uuid references public.personas (id),
  actualizado_en  timestamptz
);
create unique index modelos_nombre_unico
  on public.modelos (coalesce(cliente_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(nombre));
create index modelos_cliente_id on public.modelos (cliente_id);

create table public.categorias_gasto (
  id              uuid primary key default gen_random_uuid(),
  ambito          text not null check (ambito in ('taller', 'casa')),
  nombre          text not null check (length(trim(nombre)) > 0),
  orden           integer not null default 0,
  activo          boolean not null default true,
  creado_por      uuid references public.personas (id),
  creado_en       timestamptz not null default now(),
  actualizado_por uuid references public.personas (id),
  actualizado_en  timestamptz
);
create unique index categorias_gasto_nombre_unico on public.categorias_gasto (ambito, lower(nombre));

create table public.lotes (
  id               uuid primary key default gen_random_uuid(),
  cliente_id       uuid not null references public.clientes (id),
  modelo_id        uuid not null references public.modelos (id),
  cantidad         integer not null check (cantidad > 0),
  tarifa           numeric(10, 2) not null check (tarifa >= 0),
  importe          numeric(12, 2) generated always as (cantidad * tarifa) stored,
  fecha_recojo     date not null default public.hoy_lima(),
  fecha_entrega    date,
  fecha_aproximada boolean not null default false,
  estado           text not null default 'en_proceso'
                   check (estado in ('en_proceso', 'entregado', 'cobrado')),
  nota             text,
  creado_por       uuid references public.personas (id),
  creado_en        timestamptz not null default now(),
  actualizado_por  uuid references public.personas (id),
  actualizado_en   timestamptz,
  anulado_en       timestamptz,
  anulado_por      uuid references public.personas (id),
  motivo_anulacion text,
  constraint lotes_entrega_con_fecha check (estado = 'en_proceso' or fecha_entrega is not null),
  constraint lotes_entrega_despues_de_recojo check (fecha_entrega is null or fecha_entrega >= fecha_recojo)
);
create index lotes_fecha_recojo on public.lotes (fecha_recojo);
create index lotes_fecha_entrega on public.lotes (fecha_entrega);
create index lotes_estado_vigentes on public.lotes (estado) where anulado_en is null;
create index lotes_cliente_id on public.lotes (cliente_id);
create index lotes_modelo_id on public.lotes (modelo_id);
create index lotes_creado_por on public.lotes (creado_por);

create table public.cobros (
  id               uuid primary key default gen_random_uuid(),
  cliente_id       uuid not null references public.clientes (id),
  fecha            date not null default public.hoy_lima(),
  monto            numeric(12, 2) not null check (monto >= 0),
  nota             text,
  creado_por       uuid references public.personas (id),
  creado_en        timestamptz not null default now(),
  actualizado_por  uuid references public.personas (id),
  actualizado_en   timestamptz,
  anulado_en       timestamptz,
  anulado_por      uuid references public.personas (id),
  motivo_anulacion text
);
create index cobros_fecha on public.cobros (fecha);
create index cobros_cliente_id on public.cobros (cliente_id);

create table public.cobro_lotes (
  id               uuid primary key default gen_random_uuid(),
  cobro_id         uuid not null references public.cobros (id),
  lote_id          uuid not null references public.lotes (id),
  creado_por       uuid references public.personas (id),
  creado_en        timestamptz not null default now(),
  actualizado_por  uuid references public.personas (id),
  actualizado_en   timestamptz,
  anulado_en       timestamptz,
  anulado_por      uuid references public.personas (id),
  motivo_anulacion text
);
create index cobro_lotes_cobro_id on public.cobro_lotes (cobro_id);
-- Un lote solo puede estar en un cobro vigente.
create unique index cobro_lotes_lote_vigente on public.cobro_lotes (lote_id) where anulado_en is null;

create table public.gastos (
  id               uuid primary key default gen_random_uuid(),
  fecha            date not null default public.hoy_lima(),
  categoria_id     uuid not null references public.categorias_gasto (id),
  monto            numeric(10, 2) not null check (monto > 0),
  nota             text,
  creado_por       uuid references public.personas (id),
  creado_en        timestamptz not null default now(),
  actualizado_por  uuid references public.personas (id),
  actualizado_en   timestamptz,
  anulado_en       timestamptz,
  anulado_por      uuid references public.personas (id),
  motivo_anulacion text
);
create index gastos_fecha on public.gastos (fecha);
create index gastos_categoria_id on public.gastos (categoria_id);
create index gastos_creado_por on public.gastos (creado_por);

create table public.historial (
  id          bigint generated always as identity primary key,
  tabla       text not null,
  registro_id uuid not null,
  accion      text not null check (accion in ('crear', 'editar', 'anular', 'restaurar')),
  persona_id  uuid references public.personas (id),
  en          timestamptz not null default now(),
  antes       jsonb,
  despues     jsonb
);
create index historial_registro on public.historial (tabla, registro_id);
create index historial_en on public.historial (en);
create index historial_persona_id on public.historial (persona_id);

-- ---------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------

create function public.mi_rol()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.personas where id = auth.uid() and activo
$$;

create function public.es_miembro()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.mi_rol() is not null
$$;

create function public.es_revisor()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(public.mi_rol() = 'revisa', false)
$$;

-- ---------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------

-- Fija quién y cuándo. El cliente no puede falsearlo.
create function public.fijar_auditoria()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.creado_por      := coalesce(auth.uid(), new.creado_por);
    new.creado_en       := now();
    new.actualizado_por := null;
    new.actualizado_en  := null;
  else
    new.creado_por      := old.creado_por;
    new.creado_en       := old.creado_en;
    new.actualizado_por := coalesce(auth.uid(), new.actualizado_por);
    new.actualizado_en  := now();
  end if;
  return new;
end
$$;

-- Fija quién y cuándo se anuló. Solo quien revisa puede restaurar.
create function public.fijar_anulacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.anulado_en       := null;
    new.anulado_por      := null;
    new.motivo_anulacion := null;
  elsif old.anulado_en is null and new.anulado_en is not null then
    new.anulado_en  := now();
    new.anulado_por := coalesce(auth.uid(), new.anulado_por);
  elsif old.anulado_en is not null and new.anulado_en is null then
    if auth.uid() is not null and not public.es_revisor() then
      raise exception 'Solo quien revisa puede restaurar un registro anulado'
        using errcode = '42501';
    end if;
    new.anulado_por      := null;
    new.motivo_anulacion := null;
  else
    new.anulado_en  := old.anulado_en;
    new.anulado_por := old.anulado_por;
  end if;
  return new;
end
$$;

-- El estado de un lote cambia por entregar_lotes o registrar_cobro, o lo corrige quien revisa.
create function public.proteger_estado_lote()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.estado is distinct from old.estado
     and auth.uid() is not null
     and not public.es_revisor()
     and coalesce(current_setting('casal.cambio_estado', true), '') <> 'si' then
    raise exception 'El estado de un lote se cambia desde Entregar o Cobro'
      using errcode = '42501';
  end if;
  return new;
end
$$;

create function public.registrar_historial()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes   jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_despues jsonb := to_jsonb(new);
  v_accion  text  := 'editar';
begin
  if tg_op = 'INSERT' then
    v_accion := 'crear';
  elsif v_despues ? 'anulado_en' then
    if (v_antes ->> 'anulado_en') is null and (v_despues ->> 'anulado_en') is not null then
      v_accion := 'anular';
    elsif (v_antes ->> 'anulado_en') is not null and (v_despues ->> 'anulado_en') is null then
      v_accion := 'restaurar';
    end if;
  end if;

  insert into public.historial (tabla, registro_id, accion, persona_id, antes, despues)
  values (tg_table_name, (v_despues ->> 'id')::uuid, v_accion, auth.uid(), v_antes, v_despues);
  return null;
end
$$;

create function public.impedir_borrado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'En CaSal nada se borra: anula el registro (%).', tg_table_name
    using errcode = '42501';
end
$$;

create function public.historial_inmutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'El historial no se modifica.' using errcode = '42501';
end
$$;

-- Auditoría, historial y bloqueo de borrado en todas las tablas de datos.
do $$
declare
  t text;
begin
  foreach t in array array['personas', 'clientes', 'modelos', 'categorias_gasto',
                           'lotes', 'cobros', 'cobro_lotes', 'gastos']
  loop
    execute format('create trigger a_auditoria before insert or update on public.%I
                    for each row execute function public.fijar_auditoria()', t);
    execute format('create trigger zz_historial after insert or update on public.%I
                    for each row execute function public.registrar_historial()', t);
    execute format('create trigger no_borrar before delete on public.%I
                    for each row execute function public.impedir_borrado()', t);
    execute format('create trigger no_vaciar before truncate on public.%I
                    for each statement execute function public.impedir_borrado()', t);
  end loop;

  foreach t in array array['lotes', 'cobros', 'cobro_lotes', 'gastos']
  loop
    execute format('create trigger b_anulacion before insert or update on public.%I
                    for each row execute function public.fijar_anulacion()', t);
  end loop;
end
$$;

create trigger c_estado before update on public.lotes
  for each row execute function public.proteger_estado_lote();

create trigger inmutable before update or delete on public.historial
  for each row execute function public.historial_inmutable();
create trigger no_vaciar before truncate on public.historial
  for each statement execute function public.historial_inmutable();

-- ---------------------------------------------------------------------
-- Reglas de acceso por fila
-- ---------------------------------------------------------------------

alter table public.personas         enable row level security;
alter table public.clientes         enable row level security;
alter table public.modelos          enable row level security;
alter table public.categorias_gasto enable row level security;
alter table public.lotes            enable row level security;
alter table public.cobros           enable row level security;
alter table public.cobro_lotes      enable row level security;
alter table public.gastos           enable row level security;
alter table public.historial        enable row level security;

-- Catálogos que solo administra quien revisa.
create policy "miembros ven personas" on public.personas
  for select to authenticated using ((select public.es_miembro()));
create policy "revisa crea personas" on public.personas
  for insert to authenticated with check ((select public.es_revisor()));
create policy "revisa edita personas" on public.personas
  for update to authenticated
  using ((select public.es_revisor())) with check ((select public.es_revisor()));

create policy "miembros ven clientes" on public.clientes
  for select to authenticated using ((select public.es_miembro()));
create policy "revisa crea clientes" on public.clientes
  for insert to authenticated with check ((select public.es_revisor()));
create policy "revisa edita clientes" on public.clientes
  for update to authenticated
  using ((select public.es_revisor())) with check ((select public.es_revisor()));

create policy "miembros ven categorias" on public.categorias_gasto
  for select to authenticated using ((select public.es_miembro()));
create policy "revisa crea categorias" on public.categorias_gasto
  for insert to authenticated with check ((select public.es_revisor()));
create policy "revisa edita categorias" on public.categorias_gasto
  for update to authenticated
  using ((select public.es_revisor())) with check ((select public.es_revisor()));

-- Modelos: cualquiera los crea desde «Nuevo lote»; cada uno corrige los suyos.
create policy "miembros ven modelos" on public.modelos
  for select to authenticated using ((select public.es_miembro()));
create policy "miembros crean modelos" on public.modelos
  for insert to authenticated with check ((select public.es_miembro()));
create policy "corregir modelos" on public.modelos
  for update to authenticated
  using ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())))
  with check ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())));

-- Registros diarios: todos ven todo, cada uno corrige lo suyo y quien revisa corrige todo.
create policy "miembros ven lotes" on public.lotes
  for select to authenticated using ((select public.es_miembro()));
create policy "miembros crean lotes" on public.lotes
  for insert to authenticated with check ((select public.es_miembro()));
create policy "corregir lotes" on public.lotes
  for update to authenticated
  using ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())))
  with check ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())));

create policy "miembros ven cobros" on public.cobros
  for select to authenticated using ((select public.es_miembro()));
create policy "corregir cobros" on public.cobros
  for update to authenticated
  using ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())))
  with check ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())));

create policy "miembros ven cobro_lotes" on public.cobro_lotes
  for select to authenticated using ((select public.es_miembro()));
create policy "revisa corrige cobro_lotes" on public.cobro_lotes
  for update to authenticated
  using ((select public.es_revisor())) with check ((select public.es_revisor()));

create policy "miembros ven gastos" on public.gastos
  for select to authenticated using ((select public.es_miembro()));
create policy "miembros crean gastos" on public.gastos
  for insert to authenticated with check ((select public.es_miembro()));
create policy "corregir gastos" on public.gastos
  for update to authenticated
  using ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())))
  with check ((select public.es_revisor()) or (creado_por = (select auth.uid()) and (select public.es_miembro())));

create policy "revisa ve historial" on public.historial
  for select to authenticated using ((select public.es_revisor()));

-- ---------------------------------------------------------------------
-- Funciones de los flujos Entregar y Cobro
-- ---------------------------------------------------------------------

create function public.entregar_lotes(p_lotes uuid[], p_fecha date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lotes uuid[] := array(select distinct unnest(p_lotes));
  v_n     integer;
begin
  if not public.es_miembro() then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if coalesce(cardinality(v_lotes), 0) = 0 then
    raise exception 'Marca al menos un lote';
  end if;

  perform set_config('casal.cambio_estado', 'si', true);
  update public.lotes
     set estado = 'entregado',
         fecha_entrega = coalesce(p_fecha, public.hoy_lima())
   where id = any (v_lotes)
     and estado = 'en_proceso'
     and anulado_en is null;
  get diagnostics v_n = row_count;
  perform set_config('casal.cambio_estado', '', true);

  if v_n <> cardinality(v_lotes) then
    raise exception 'Algún lote ya no está en proceso. Actualiza la lista e inténtalo de nuevo.';
  end if;
  return v_n;
end
$$;

create function public.registrar_cobro(
  p_cliente_id uuid,
  p_monto      numeric,
  p_lotes      uuid[],
  p_fecha      date default null,
  p_nota       text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lotes uuid[] := array(select distinct unnest(p_lotes));
  v_n     integer;
  v_cobro uuid;
begin
  if not public.es_miembro() then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if coalesce(cardinality(v_lotes), 0) = 0 then
    raise exception 'Marca al menos un lote';
  end if;

  select count(*) into v_n
    from (select 1
            from public.lotes
           where id = any (v_lotes)
             and estado = 'entregado'
             and anulado_en is null
             and cliente_id = p_cliente_id
             for update) s;
  if v_n <> cardinality(v_lotes) then
    raise exception 'Algún lote no está entregado, ya se cobró o es de otro cliente.';
  end if;

  insert into public.cobros (cliente_id, fecha, monto, nota)
  values (p_cliente_id, coalesce(p_fecha, public.hoy_lima()), p_monto, p_nota)
  returning id into v_cobro;

  insert into public.cobro_lotes (cobro_id, lote_id)
  select v_cobro, l from unnest(v_lotes) as l;

  perform set_config('casal.cambio_estado', 'si', true);
  update public.lotes set estado = 'cobrado' where id = any (v_lotes);
  perform set_config('casal.cambio_estado', '', true);

  return v_cobro;
end
$$;

-- ---------------------------------------------------------------------
-- Vistas
-- ---------------------------------------------------------------------

-- Cobros con lo calculado según sus lotes y la diferencia.
create view public.v_cobros
with (security_invoker = true)
as
select c.id,
       c.cliente_id,
       c.fecha,
       c.monto,
       c.nota,
       c.creado_por,
       c.creado_en,
       c.anulado_en,
       count(l.id)                              as lotes,
       coalesce(sum(l.cantidad), 0)             as prendas,
       coalesce(sum(l.importe), 0)              as calculado,
       c.monto - coalesce(sum(l.importe), 0)    as diferencia
  from public.cobros c
  left join public.cobro_lotes cl on cl.cobro_id = c.id and cl.anulado_en is null
  left join public.lotes l on l.id = cl.lote_id
 group by c.id;

-- ---------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke delete, truncate on all tables in schema public from authenticated;
revoke insert, update on public.historial from authenticated;
revoke insert on public.cobros, public.cobro_lotes from authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.hoy_lima(),
  public.mi_rol(),
  public.es_miembro(),
  public.es_revisor(),
  public.entregar_lotes(uuid[], date),
  public.registrar_cobro(uuid, numeric, uuid[], date, text)
to authenticated;
