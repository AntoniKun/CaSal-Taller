-- Las funciones de trigger no se llaman desde la app.
-- Se quita el permiso de ejecución que Supabase da por defecto a los usuarios con sesión.
-- Los triggers siguen funcionando: PostgreSQL no revisa este permiso al dispararlos.

revoke execute on function
  public.fijar_auditoria(),
  public.fijar_anulacion(),
  public.proteger_estado_lote(),
  public.registrar_historial(),
  public.impedir_borrado(),
  public.historial_inmutable()
from authenticated, public;
