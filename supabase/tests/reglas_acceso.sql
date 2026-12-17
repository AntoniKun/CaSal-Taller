-- CaSal Taller · Pruebas de las reglas de acceso.
--
-- Requiere las personas, el cliente y las categorías de seed.sql. Crea sus propios lotes,
-- así que sirve aunque ya haya datos de prueba. Se ejecuta en el editor SQL de Supabase.
-- Al final lanza un error a propósito con los resultados: así todo lo que hizo se deshace.
-- Cada línea debe coincidir con lo esperado o decir «bloqueado ✔».

do $$
declare
  rosa  uuid := '11111111-1111-4111-8111-111111111111';
  jorge uuid := '22222222-2222-4222-8222-222222222222';
  ana   uuid := '33333333-3333-4333-8333-333333333333';
  cli   uuid := 'c0000000-0000-4000-8000-000000000001';
  r text := E'\n';
  n int; x text; v uuid;
  m uuid; cat uuid; l_jorge uuid; l_rosa uuid; g_rosa uuid;
begin
  select id into m   from public.modelos where cliente_id = cli and activo order by nombre limit 1;
  select id into cat from public.categorias_gasto order by nombre limit 1;

  -- Jorge registra un lote ---------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', jorge, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  insert into public.lotes (cliente_id, modelo_id, cantidad, tarifa) values (cli, m, 50, 1.90) returning id into l_jorge;

  -- Rosa (registra) ----------------------------------------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', json_build_object('sub', rosa, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into n from public.lotes;     r := r || format('01 Rosa ve lotes: %s (esperado >0)', n) || E'\n';
  select count(*) into n from public.historial; r := r || format('02 Rosa ve historial: %s (esperado 0)', n) || E'\n';

  begin
    insert into public.lotes (cliente_id, modelo_id, cantidad, tarifa, creado_por)
    values (cli, m, 30, 1.90, jorge) returning id, creado_por::text into l_rosa, x;
    r := r || format('03 Rosa crea lote firmando como Jorge: creado_por=%s (esperado Rosa)',
                     case when x = rosa::text then 'Rosa' else x end) || E'\n';
  exception when others then r := r || '03 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  update public.lotes set cantidad = 32 where id = l_rosa; get diagnostics n = row_count;
  r := r || format('04 Rosa corrige su lote: %s fila (esperado 1)', n) || E'\n';

  update public.lotes set cantidad = 99 where id = l_jorge; get diagnostics n = row_count;
  r := r || format('05 Rosa corrige lote de Jorge: %s filas (esperado 0)', n) || E'\n';

  begin
    update public.lotes set estado = 'cobrado', fecha_entrega = fecha_recojo where id = l_rosa;
    r := r || '06 FALLO: Rosa cambió el estado a mano' || E'\n';
  exception when others then r := r || '06 Rosa cambia estado a mano: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    delete from public.lotes where id = l_rosa;
    r := r || '07 FALLO: Rosa borró un lote' || E'\n';
  exception when others then r := r || '07 Rosa borra lote: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    n := public.entregar_lotes(array[l_rosa, l_jorge]);
    r := r || format('08 Rosa entrega su lote y el de Jorge: %s lotes (esperado 2)', n) || E'\n';
  exception when others then r := r || '08 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  begin
    n := public.entregar_lotes(array[l_rosa]);
    r := r || '09 FALLO: entregó dos veces' || E'\n';
  exception when others then r := r || '09 Entregar dos veces: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  begin
    v := public.registrar_cobro(cli, 150.00, array[l_rosa, l_jorge], null, 'Prueba');
    select format('calculado=%s diferencia=%s', calculado, diferencia) into x from public.v_cobros where id = v;
    r := r || '10 Rosa registra cobro de 150: ' || x || ' (esperado 155.80 y -5.80)' || E'\n';
  exception when others then r := r || '10 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  select string_agg(estado, ',' order by estado) into x from public.lotes where id in (l_rosa, l_jorge);
  r := r || '11 Estados: ' || x || ' (esperado cobrado,cobrado)' || E'\n';

  begin
    insert into public.personas (id, nombre, rol) values (gen_random_uuid(), 'Intrusa', 'revisa');
    r := r || '12 FALLO: Rosa creó una persona' || E'\n';
  exception when others then r := r || '12 Rosa crea persona: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  insert into public.gastos (categoria_id, monto) values (cat, 18.50) returning id into g_rosa;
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

  begin
    perform public.anular_cobro(v, 'Prueba');
    select string_agg(estado, ',' order by estado) into x from public.lotes where id in (l_rosa, l_jorge);
    r := r || '16 Rosa anula su cobro, lotes: ' || x || ' (esperado entregado,entregado)' || E'\n';
  exception when others then r := r || '16 ERROR inesperado: ' || sqlerrm || E'\n'; end;

  -- Ana (revisa) -------------------------------------------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into n from public.historial; r := r || format('17 Ana ve historial: %s (esperado >0)', n) || E'\n';
  update public.lotes set nota = 'Revisado' where id = l_jorge; get diagnostics n = row_count;
  r := r || format('18 Ana corrige lote de Jorge: %s fila (esperado 1)', n) || E'\n';
  update public.gastos set anulado_en = null where id = g_rosa; get diagnostics n = row_count;
  r := r || format('19 Ana restaura el gasto: %s fila (esperado 1)', n) || E'\n';
  select string_agg(accion, ',' order by en, id) into x from public.historial where registro_id = g_rosa;
  r := r || '20 Historial del gasto: ' || x || ' (esperado crear,anular,restaurar)' || E'\n';

  -- Usuario con sesión que no es de la familia ---------------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into n from public.lotes; r := r || format('21 Extraño ve lotes: %s (esperado 0)', n) || E'\n';
  begin
    n := public.entregar_lotes(array[l_jorge]);
    r := r || '22 FALLO: extraño entregó' || E'\n';
  exception when others then r := r || '22 Extraño usa Entregar: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  -- Anónimo --------------------------------------------------------------------
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  begin
    select count(*) into n from public.lotes;
    r := r || format('23 FALLO: anónimo ve %s lotes', n) || E'\n';
  exception when others then r := r || '23 Anónimo lee lotes: bloqueado ✔ (' || sqlerrm || ')' || E'\n'; end;

  raise exception 'RESULTADOS (todo se deshace):%', r;
end
$$;
