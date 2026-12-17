-- Mensajes sin precios para algunos clientes y medio de pago en los cobros.
-- - clientes.mostrar_precios: si es falso, los mensajes de entrega y la lista de trabajo
--   muestran solo modelo y cantidad. Solo quien revisa puede cambiarlo (regla de clientes).
-- - cobros.medio: cómo se pagó; por defecto Yape.

alter table public.clientes
  add column mostrar_precios boolean not null default true;

alter table public.cobros
  add column medio text not null default 'yape'
  check (medio in ('yape', 'efectivo', 'otro'));

-- registrar_cobro recibe el medio de pago. La llamada anterior, sin p_medio, sigue funcionando.
drop function public.registrar_cobro(uuid, numeric, uuid[], date, text);

create function public.registrar_cobro(
  p_cliente_id uuid,
  p_monto      numeric,
  p_lotes      uuid[],
  p_fecha      date default null,
  p_nota       text default null,
  p_medio      text default 'yape'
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

  insert into public.cobros (cliente_id, fecha, monto, nota, medio)
  values (p_cliente_id, coalesce(p_fecha, public.hoy_lima()), p_monto, p_nota, coalesce(p_medio, 'yape'))
  returning id into v_cobro;

  insert into public.cobro_lotes (cobro_id, lote_id)
  select v_cobro, l from unnest(v_lotes) as l;

  perform set_config('casal.cambio_estado', 'si', true);
  update public.lotes set estado = 'cobrado' where id = any (v_lotes);
  perform set_config('casal.cambio_estado', '', true);

  return v_cobro;
end
$$;

revoke execute on function public.registrar_cobro(uuid, numeric, uuid[], date, text, text) from public, anon;
grant execute on function public.registrar_cobro(uuid, numeric, uuid[], date, text, text) to authenticated;

-- La vista de cobros incluye el medio de pago (columna nueva al final).
create or replace view public.v_cobros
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
       c.monto - coalesce(sum(l.importe), 0)    as diferencia,
       c.medio
  from public.cobros c
  left join public.cobro_lotes cl on cl.cobro_id = c.id and cl.anulado_en is null
  left join public.lotes l on l.id = cl.lote_id
 group by c.id;
