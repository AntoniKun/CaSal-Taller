-- Lo que registra un celular aparece en el otro al momento (Supabase Realtime).
-- Realtime respeta las reglas de acceso por fila: cada quien recibe solo lo que puede ver.
alter publication supabase_realtime add table
  public.lotes,
  public.gastos,
  public.cobros,
  public.cobro_lotes,
  public.modelos,
  public.clientes,
  public.categorias_gasto,
  public.personas;
