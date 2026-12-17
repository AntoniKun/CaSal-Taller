// Descripción legible de un cambio del historial.

const OCULTOS = new Set([
  'id', 'creado_por', 'creado_en', 'actualizado_por', 'actualizado_en',
  'anulado_en', 'anulado_por', 'importe',
])

export interface Cambio {
  campo: string
  antes: unknown
  despues: unknown
}

/** Campos que cambiaron entre dos versiones de un registro, sin los de auditoría. */
export function camposCambiados(
  antes: Record<string, unknown> | null,
  despues: Record<string, unknown> | null,
): Cambio[] {
  if (!antes || !despues) return []
  return Object.keys(despues)
    .filter((k) => !OCULTOS.has(k) && JSON.stringify(antes[k]) !== JSON.stringify(despues[k]))
    .map((k) => ({ campo: k, antes: antes[k], despues: despues[k] }))
}

export const NOMBRE_TABLA: Record<string, string> = {
  lotes: 'lote',
  gastos: 'gasto',
  cobros: 'cobro',
  cobro_lotes: 'lote de un cobro',
  modelos: 'modelo',
  clientes: 'cliente',
  categorias_gasto: 'categoría',
  personas: 'persona',
}

export const NOMBRE_ACCION: Record<string, string> = {
  crear: 'creó',
  editar: 'corrigió',
  anular: 'anuló',
  restaurar: 'restauró',
}

export function valorLegible(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'sí' : 'no'
  return String(v)
}
