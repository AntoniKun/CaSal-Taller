-- CaSal Taller · Pruebas de las reglas de acceso.
--
-- Requiere los datos de seed.sql. Se ejecuta en el editor SQL de Supabase.
-- Al final lanza un error a propósito con los resultados: así todo lo que hizo se deshace.
-- Cada línea debe coincidir con lo esperado o decir «bloqueado ✔».

do $$
declare
  rosa  uuid := '11111111-1111-4111-8111-111111111111';
  jorge uuid := '22222222-2222-4222-8222-222222222222';
  ana   uuid := '33333333-3333-4333-8333-333333333333';
  cli   uuid := 'c0000000-0000-4000-8000-000000000001';
  r text := E'\n';
  n int; x text; v uuid; nuevo uuid;
  l_cargo uuid; l_jogger uuid; l_clasico uuid; l_pitillo uuid; g_rosa uuid; m_bermuda uuid;
begin
  select id into l_cargo   from public.lotes where modelo_id = (select id from public.modelos where nombre = 'Cargo');
  select id into l_jogger  from public.lotes where modelo_id = (select id from public.modelos where nombre = 'Jogger');
  select id into l_clasico from public.lotes where modelo_id = (select id from public.modelos where nombre = 'Clásico');
  select id into l_pitillo from public.lotes where modelo_id = (select id from public.modelos where nombre = 'Pitillo');
  select id into m_bermuda from public.modelos where nombre = 'Bermuda';
  select id into g_rosa    from public.gastos where creado_por = rosa and monto = 18.50;

  -- Rosa (registra) ------------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', rosa, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into n from public.lotes;     r := r || format('01 Rosa ve lotes: %s (esperado 4)', n) || E'\n';
  select count(*) into n from public.historial; r := r || format('02 Rosa ve historial: %s (esperado 0)', n) || E'\n';

  begin
    insert into public.lotes (cliente_id, modelo_id, cantidad, tarifa, creado_por)
    values (cli, m_bermuda, 30, 1.90, jorge) returning id, creado_por::text into nuevo, x;
    r := r || format('03 Rosa crea lote firmando como Jorge: creado_por=%s (esperado Rosa)',
                     case when x = rosa::text then 'Rosa' else x end) || E'\n';
  exception when others then r := r || '03 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  update public.lotes set cantidad = 32 where id = nuevo; get diagnostics n = row_count;
  r := r || format('04 Rosa corrige su lote: %s fila (esperado 1)', n) || E'\n';

  update public.lotes set cantidad = 99 where id = l_pitillo; get diagnostics n = row_count;
  r := r || format('05 Rosa corrige lote de Jorge: %s filas (esperado 0)', n) || E'\n';

  begin
    update public.lotes set estado = 'cobrado', fecha_entrega = fecha_recojo where id = l_clasico;
    r := r || '06 FALLO: Rosa cambió el estado a mano' || E'\n';
  exception when others then r := r || '06 Rosa cambia estado a mano: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    delete from public.lotes where id = nuevo;
    r := r || '07 FALLO: Rosa borró un lote' || E'\n';
  exception when others then r := r || '07 Rosa borra lote: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    n := public.entregar_lotes(array[l_clasico, l_pitillo]);
    r := r || format('08 Rosa entrega su lote y el de Jorge: %s lotes (esperado 2)', n) || E'\n';
  exception when others then r := r || '08 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  begin
    n := public.entregar_lotes(array[l_clasico]);
    r := r || '09 FALLO: entregó dos veces' || E'\n';
  exception when others then r := r || '09 Entregar dos veces: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    v := public.registrar_cobro(cli, 240.00, array[l_cargo, l_jogger], null, 'Prueba');
    select format('calculado=%s diferencia=%s', calculado, diferencia) into x from public.v_cobros where id = v;
    r := r || '10 Rosa registra cobro de 240: ' || x || ' (esperado 249.00 y -9.00)' || E'\n';
  exception when others then r := r || '10 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  select string_agg(estado, ',' order by estado) into x
    from public.lotes where id in (l_cargo, l_jogger, l_clasico, l_pitillo);
  r := r || '11 Estados: ' || x || ' (esperado cobrado,cobrado,entregado,entregado)' || E'\n';

  begin
    insert into public.personas (id, nombre, rol) values (gen_random_uuid(), 'Intrusa', 'revisa');
    r := r || '12 FALLO: Rosa creó una persona' || E'\n';
  exception when others then r := r || '12 Rosa crea persona: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  update public.gastos set anulado_en = now(), motivo_anulacion = 'Repetido' where id = g_rosa;
  get diagnostics n = row_count;
  select coalesce(anulado_por::text, 'null') into x from public.gastos where id = g_rosa;
  r := r || format('13 Rosa anula su gasto: %s fila, anulado_por=%s (esperado 1 y Rosa)', n,
                   case when x = rosa::text then 'Rosa' else x end) || E'\n';

  begin
    update public.gastos set anulado_en = null where id = g_rosa;
    r := r || '14 FALLO: Rosa restauró' || E'\n';
  exception when others then r := r || '14 Rosa restaura: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    insert into public.cobros (cliente_id, monto) values (cli, 1);
    r := r || '15 FALLO: cobro directo sin función' || E'\n';
  exception when others then r := r || '15 Cobro directo sin función: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  -- Ana (revisa) ---------------------------------------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into n from public.historial; r := r || format('16 Ana ve historial: %s (esperado >0)', n) || E'\n';
  update public.lotes set nota = 'Revisado' where id = l_pitillo; get diagnostics n = row_count;
  r := r || format('17 Ana corrige lote de Jorge: %s fila (esperado 1)', n) || E'\n';
  update public.gastos set anulado_en = null where id = g_rosa; get diagnostics n = row_count;
  r := r || format('18 Ana restaura el gasto: %s fila (esperado 1)', n) || E'\n';
  select string_agg(accion, ',' order by id) into x from public.historial where registro_id = g_rosa;
  r := r || '19 Historial del gasto: ' || x || ' (esperado crear,anular,restaurar)' || E'\n';

  -- Usuario con sesión que no es de la familia ----------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.lotes; r := r || format('20 Extraño ve lotes: %s (esperado 0)', n) || E'\n';
  begin
    n := public.entregar_lotes(array[l_clasico]);
    r := r || '21 FALLO: extraño entregó' || E'\n';
  exception when others then r := r || '21 Extraño usa Entregar: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  -- Anónimo ----------------------------------------------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  begin
    select count(*) into n from public.lotes;
    r := r || format('22 FALLO: anónimo ve %s lotes', n) || E'\n';
  exception when others then r := r || '22 Anónimo lee lotes: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  raise exception 'RESULTADOS (todo se deshace):%', r;
end
$$;
