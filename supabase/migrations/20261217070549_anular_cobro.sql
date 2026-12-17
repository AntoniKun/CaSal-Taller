-- Anular un cobro: el cobro y sus enlaces quedan anulados y los lotes vuelven a «entregado».
-- Lo puede hacer quien lo registró o quien revisa. Nada se borra.
create function public.anular_cobro(p_cobro uuid, p_motivo text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creador uuid;
  v_n       integer;
begin
  select creado_por into v_creador
    from public.cobros
   where id = p_cobro and anulado_en is null
     for update;
  if not found then
    raise exception 'El cobro no existe o ya está anulado.';
  end if;
  if not (public.es_revisor() or (public.es_miembro() and v_creador = auth.uid())) then
    raise exception 'Solo quien registró el cobro o quien revisa puede anularlo.' using errcode = '42501';
  end if;

  update public.cobros
     set anulado_en = now(), motivo_anulacion = p_motivo
   where id = p_cobro;

  perform set_config('casal.cambio_estado', 'si', true);
  update public.lotes
     set estado = 'entregado'
   where id in (select lote_id from public.cobro_lotes where cobro_id = p_cobro and anulado_en is null)
     and estado = 'cobrado';
  get diagnostics v_n = row_count;
  perform set_config('casal.cambio_estado', '', true);

  update public.cobro_lotes
     set anulado_en = now(), motivo_anulacion = coalesce(p_motivo, 'Cobro anulado')
   where cobro_id = p_cobro and anulado_en is null;

  return v_n;
end
$$;

revoke execute on function public.anular_cobro(uuid, text) from public, anon;
grant execute on function public.anular_cobro(uuid, text) to authenticated;
