// Cálculos sobre los datos cargados (sin acceso a la red).

import { sumarMontos } from './dinero'
import { inicioSemana } from './fechas'

interface LoteBase {
  id: string
  modelo_id: string
  cantidad: number
  importe: number
  fecha_recojo: string
  estado: string
  anulado_en: string | null
  creado_por: string | null
  creado_en: string
}

interface ModeloBase {
  id: string
  nombre: string
  activo: boolean
}

export const vigentes = <T extends { anulado_en: string | null }>(filas: T[]): T[] =>
  filas.filter((f) => f.anulado_en === null)

/** Prendas e importe bruto de los lotes recogidos en la semana de la fecha. */
export function resumenSemana(lotes: LoteBase[], fecha: string): { prendas: number; importe: number; lotes: number } {
  const semana = inicioSemana(fecha)
  const deLaSemana = vigentes(lotes).filter((l) => inicioSemana(l.fecha_recojo) === semana)
  return {
    prendas: deLaSemana.reduce((t, l) => t + l.cantidad, 0),
    importe: sumarMontos(deLaSemana.map((l) => l.importe)),
    lotes: deLaSemana.length,
  }
}

/** Modelos activos, primero los más usados y después por nombre. */
export function ordenarModelosPorUso<M extends ModeloBase>(modelos: M[], lotes: LoteBase[]): M[] {
  const usos = new Map<string, number>()
  for (const l of vigentes(lotes)) usos.set(l.modelo_id, (usos.get(l.modelo_id) ?? 0) + 1)
  return modelos
    .filter((m) => m.activo)
    .sort((a, b) => (usos.get(b.id) ?? 0) - (usos.get(a.id) ?? 0) || a.nombre.localeCompare(b.nombre, 'es'))
}

/** El último lote que registró cada persona (para «Jorge: Cargo 80, hace 5 min»). */
export function ultimoPorPersona<L extends LoteBase>(lotes: L[]): Map<string, L> {
  const ultimos = new Map<string, L>()
  for (const l of vigentes(lotes)) {
    if (!l.creado_por) continue
    const previo = ultimos.get(l.creado_por)
    if (!previo || l.creado_en > previo.creado_en) ultimos.set(l.creado_por, l)
  }
  return ultimos
}

/** Agrupa por semana (lunes), de la más reciente a la más antigua. */
export function agruparPorSemana<L extends LoteBase>(lotes: L[]): { semana: string; lotes: L[] }[] {
  const grupos = new Map<string, L[]>()
  for (const l of lotes) {
    const s = inicioSemana(l.fecha_recojo)
    grupos.set(s, [...(grupos.get(s) ?? []), l])
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([semana, ls]) => ({ semana, lotes: ls }))
}

/**
 * Tarifa del lote más reciente de ese modelo (por fecha de recojo y, si empatan, por registro).
 * Sirve para proponer la tarifa al registrar, porque los precios cambian seguido.
 */
export function ultimaTarifa<L extends { modelo_id: string; tarifa: number; fecha_recojo: string; creado_en: string; anulado_en: string | null }>(
  modeloId: string,
  lotes: L[],
): number | null {
  let ultimo: L | null = null
  for (const l of vigentes(lotes)) {
    if (l.modelo_id !== modeloId) continue
    if (
      !ultimo ||
      l.fecha_recojo > ultimo.fecha_recojo ||
      (l.fecha_recojo === ultimo.fecha_recojo && l.creado_en > ultimo.creado_en)
    )
      ultimo = l
  }
  return ultimo ? ultimo.tarifa : null
}

/**
 * Lotes entregados entre dos fechas de entrega, ambas incluidas.
 * Una fecha vacía no limita ese lado.
 */
export function entregadosEntre<L extends { fecha_entrega: string | null }>(lotes: L[], desde: string, hasta: string): L[] {
  return lotes.filter(
    (l) => l.fecha_entrega !== null && (!desde || l.fecha_entrega >= desde) && (!hasta || l.fecha_entrega <= hasta),
  )
}
