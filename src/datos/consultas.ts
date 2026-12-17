// Lecturas y escrituras en Supabase. Cada función lanza un Error con un mensaje para mostrar.

import { sumarDias, hoyLima } from '../logica/fechas'
import { supabase } from './supabase'
import type {
  CategoriaGasto,
  Cliente,
  CobroResumen,
  Gasto,
  Lote,
  MedioPago,
  Modelo,
  Persona,
  RegistroHistorial,
} from './tipos'

function fallo(error: { message: string } | null, accion: string): void {
  if (!error) return
  const sinRed = /fetch|network/i.test(error.message)
  throw new Error(sinRed ? `Sin conexión: no se pudo ${accion}.` : `No se pudo ${accion}: ${error.message}`)
}

const num = (v: unknown): number => Number(v ?? 0)

function normalizarLote(l: Lote): Lote {
  return { ...l, cantidad: num(l.cantidad), tarifa: num(l.tarifa), importe: num(l.importe) }
}

// --- Catálogos ---------------------------------------------------------------

export interface Catalogos {
  personas: Persona[]
  clientes: Cliente[]
  modelos: Modelo[]
  categorias: CategoriaGasto[]
}

export async function cargarCatalogos(): Promise<Catalogos> {
  const [p, c, m, g] = await Promise.all([
    supabase.from('personas').select('*').order('nombre'),
    supabase.from('clientes').select('*').order('nombre'),
    supabase.from('modelos').select('*').order('nombre'),
    supabase.from('categorias_gasto').select('*').order('ambito').order('orden').order('nombre'),
  ])
  fallo(p.error ?? c.error ?? m.error ?? g.error, 'cargar los datos')
  return {
    personas: (p.data ?? []) as Persona[],
    clientes: (c.data ?? []) as Cliente[],
    modelos: ((m.data ?? []) as Modelo[]).map((x) => ({ ...x, tarifa_habitual: num(x.tarifa_habitual) })),
    categorias: (g.data ?? []) as CategoriaGasto[],
  }
}

export async function crearModelo(datos: { nombre: string; tarifa_habitual: number; cliente_id: string | null }): Promise<Modelo> {
  const { data, error } = await supabase.from('modelos').insert(datos).select().single()
  if (error?.code === '23505') throw new Error('Ya existe un modelo con ese nombre.')
  fallo(error, 'guardar el modelo')
  return { ...(data as Modelo), tarifa_habitual: num((data as Modelo).tarifa_habitual) }
}

export async function guardarCatalogo(
  tabla: 'personas' | 'clientes' | 'modelos' | 'categorias_gasto',
  id: string,
  cambios: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from(tabla).update(cambios).eq('id', id)
  fallo(error, 'guardar el cambio')
}

export async function crearEnCatalogo(
  tabla: 'clientes' | 'categorias_gasto',
  datos: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from(tabla).insert(datos)
  if (error?.code === '23505') throw new Error('Ya existe uno con ese nombre.')
  fallo(error, 'guardar')
}

// --- Lotes ---------------------------------------------------------------------

/** Lotes vigentes y anulados de las últimas semanas, más todos los que aún no se cobran. */
export async function cargarLotes(semanas = 12): Promise<Lote[]> {
  const desde = sumarDias(hoyLima(), -7 * semanas)
  const { data, error } = await supabase
    .from('lotes')
    .select('*')
    .or(`estado.neq.cobrado,fecha_recojo.gte.${desde}`)
    .order('fecha_recojo', { ascending: false })
    .order('creado_en', { ascending: false })
  fallo(error, 'cargar los lotes')
  return ((data ?? []) as Lote[]).map(normalizarLote)
}

/** Lotes vigentes con el mismo modelo, la misma cantidad y el mismo día (posible repetido). */
export async function buscarLotesIguales(modeloId: string, cantidad: number, fecha: string): Promise<Lote[]> {
  const { data, error } = await supabase
    .from('lotes')
    .select('*')
    .eq('modelo_id', modeloId)
    .eq('cantidad', cantidad)
    .eq('fecha_recojo', fecha)
    .is('anulado_en', null)
  fallo(error, 'revisar si el lote ya estaba')
  return ((data ?? []) as Lote[]).map(normalizarLote)
}

export async function crearLote(datos: {
  cliente_id: string
  modelo_id: string
  cantidad: number
  tarifa: number
  fecha_recojo: string
  nota: string | null
}): Promise<Lote> {
  const { data, error } = await supabase.from('lotes').insert(datos).select().single()
  fallo(error, 'guardar el lote')
  return normalizarLote(data as Lote)
}

export async function actualizarLote(
  id: string,
  cambios: Partial<Pick<Lote, 'modelo_id' | 'cantidad' | 'tarifa' | 'fecha_recojo' | 'fecha_entrega' | 'nota' | 'estado'>>,
): Promise<void> {
  const { data, error } = await supabase.from('lotes').update(cambios).eq('id', id).select('id')
  fallo(error, 'guardar el cambio')
  if (!data?.length) throw new Error('Solo puedes corregir los lotes que registraste.')
}

export async function anularRegistro(
  tabla: 'lotes' | 'gastos' | 'cobros',
  id: string,
  motivo: string,
): Promise<void> {
  const { data, error } = await supabase
    .from(tabla)
    .update({ anulado_en: new Date().toISOString(), motivo_anulacion: motivo || null })
    .eq('id', id)
    .select('id')
  fallo(error, 'anular')
  if (!data?.length) throw new Error('Solo puedes anular lo que registraste.')
}

export async function restaurarRegistro(tabla: 'lotes' | 'gastos' | 'cobros', id: string): Promise<void> {
  const { error } = await supabase.from(tabla).update({ anulado_en: null }).eq('id', id)
  fallo(error, 'restaurar')
}

export async function entregarLotes(ids: string[], fecha: string): Promise<number> {
  const { data, error } = await supabase.rpc('entregar_lotes', { p_lotes: ids, p_fecha: fecha })
  fallo(error, 'marcar la entrega')
  return data as number
}

export async function registrarCobro(datos: {
  cliente_id: string
  monto: number
  lotes: string[]
  fecha: string
  nota: string | null
  medio: MedioPago
}): Promise<string> {
  const { data, error } = await supabase.rpc('registrar_cobro', {
    p_cliente_id: datos.cliente_id,
    p_monto: datos.monto,
    p_lotes: datos.lotes,
    p_fecha: datos.fecha,
    p_nota: datos.nota ?? undefined,
    p_medio: datos.medio,
  })
  fallo(error, 'guardar el cobro')
  return data as string
}

// --- Cobros --------------------------------------------------------------------

export async function anularCobro(id: string, motivo: string): Promise<void> {
  const { error } = await supabase.rpc('anular_cobro', { p_cobro: id, p_motivo: motivo || null })
  fallo(error, 'anular el cobro')
}

export async function cargarCobros(): Promise<CobroResumen[]> {
  const { data, error } = await supabase.from('v_cobros').select('*').order('fecha', { ascending: false })
  fallo(error, 'cargar los cobros')
  return ((data ?? []) as CobroResumen[]).map((c) => ({
    ...c,
    monto: num(c.monto),
    calculado: num(c.calculado),
    diferencia: num(c.diferencia),
    lotes: num(c.lotes),
    prendas: num(c.prendas),
  }))
}

export async function lotesDeCobro(cobroId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('cobro_lotes')
    .select('lote_id')
    .eq('cobro_id', cobroId)
    .is('anulado_en', null)
  fallo(error, 'cargar el cobro')
  return (data ?? []).map((f) => f.lote_id as string)
}

// --- Gastos --------------------------------------------------------------------

export async function cargarGastos(desde: string, hasta: string): Promise<Gasto[]> {
  const { data, error } = await supabase
    .from('gastos')
    .select('*')
    .gte('fecha', desde)
    .lte('fecha', hasta)
    .order('fecha', { ascending: false })
    .order('creado_en', { ascending: false })
  fallo(error, 'cargar los gastos')
  return ((data ?? []) as Gasto[]).map((g) => ({ ...g, monto: num(g.monto) }))
}

export async function cargarGasto(id: string): Promise<Gasto | null> {
  const { data, error } = await supabase.from('gastos').select('*').eq('id', id).maybeSingle()
  fallo(error, 'cargar el gasto')
  return data ? { ...(data as Gasto), monto: num((data as Gasto).monto) } : null
}

export async function crearGasto(datos: {
  fecha: string
  categoria_id: string
  monto: number
  nota: string | null
}): Promise<void> {
  const { error } = await supabase.from('gastos').insert(datos)
  fallo(error, 'guardar el gasto')
}

export async function actualizarGasto(
  id: string,
  cambios: Partial<Pick<Gasto, 'fecha' | 'categoria_id' | 'monto' | 'nota'>>,
): Promise<void> {
  const { data, error } = await supabase.from('gastos').update(cambios).eq('id', id).select('id')
  fallo(error, 'guardar el cambio')
  if (!data?.length) throw new Error('Solo puedes corregir los gastos que registraste.')
}

// --- Revisión ------------------------------------------------------------------

export async function cargarHistorial(limite = 200): Promise<RegistroHistorial[]> {
  const { data, error } = await supabase
    .from('historial')
    .select('*')
    .order('en', { ascending: false })
    .limit(limite)
  fallo(error, 'cargar el historial')
  return (data ?? []) as RegistroHistorial[]
}

/** Todas las filas de una tabla, de 1000 en 1000, para exportar. */
export async function exportarTabla(tabla: string): Promise<Record<string, unknown>[]> {
  const filas: Record<string, unknown>[] = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await supabase.from(tabla).select('*').range(desde, desde + 999)
    fallo(error, `exportar ${tabla}`)
    filas.push(...((data ?? []) as Record<string, unknown>[]))
    if (!data || data.length < 1000) break
  }
  return filas
}
