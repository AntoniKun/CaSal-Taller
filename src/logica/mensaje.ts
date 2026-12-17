// Mensaje de entrega con formato de WhatsApp (*negrita*).

import { calcularImporte, formatearSoles, sumarMontos } from './dinero'
import { formatearDiaMes, formatearFecha } from './fechas'

export interface PartidaEntrega {
  modelo: string
  cantidad: number
  tarifa: number
}

export interface OpcionesMensaje {
  fecha: string // AAAA-MM-DD
  partidas: PartidaEntrega[]
  /** Si es falso, solo modelo y cantidad (para clientes que fijan el precio al pagar). */
  conPrecios?: boolean
  saludo?: string
  cierre?: string
}

/**
 * Junta las líneas iguales: mismo modelo y misma tarifa con precios;
 * solo mismo modelo sin precios (la tarifa no se muestra, así que no separa).
 */
export function agruparPartidas(partidas: PartidaEntrega[], conPrecios = true): PartidaEntrega[] {
  const grupos = new Map<string, PartidaEntrega>()
  for (const p of partidas) {
    const clave = conPrecios ? `${p.modelo}|${p.tarifa}` : p.modelo
    const previa = grupos.get(clave)
    if (previa) previa.cantidad += p.cantidad
    else grupos.set(clave, { ...p })
  }
  return [...grupos.values()]
}

function linea(p: PartidaEntrega, conPrecios: boolean, negrita: boolean): string {
  const modelo = negrita ? `*${p.modelo}*` : p.modelo
  if (!conPrecios) return `- ${modelo}: ${p.cantidad}`
  return `- ${modelo}: ${p.cantidad} × ${formatearSoles(p.tarifa)} = ${formatearSoles(calcularImporte(p.cantidad, p.tarifa))}`
}

function lineaTotal(grupos: PartidaEntrega[], conPrecios: boolean): string {
  const prendas = grupos.reduce((t, p) => t + p.cantidad, 0)
  if (!conPrecios) return `*Total: ${prendas} prendas*`
  const total = sumarMontos(grupos.map((p) => calcularImporte(p.cantidad, p.tarifa)))
  return `*Total: ${prendas} prendas · ${formatearSoles(total)}*`
}

export function armarMensajeEntrega({
  fecha,
  partidas,
  conPrecios = true,
  saludo = '*CaSal · Entrega de lote*',
  cierre = 'Gracias 🙏',
}: OpcionesMensaje): string {
  const grupos = agruparPartidas(partidas, conPrecios)
  return [
    saludo,
    `Fecha: ${formatearFecha(fecha)}`,
    '',
    ...grupos.map((p) => linea(p, conPrecios, true)),
    '',
    lineaTotal(grupos, conPrecios),
    '',
    cierre,
  ].join('\n')
}

// --- Lista de trabajo entregado (varias entregas juntas) ------------------------

export type FormatoLista = 'fecha' | 'modelo' | 'ambos'

export interface EntregaLista extends PartidaEntrega {
  fecha: string // fecha de entrega, AAAA-MM-DD
}

export interface OpcionesLista {
  entregas: EntregaLista[]
  formato: FormatoLista
  conPrecios?: boolean
  saludo?: string
  cierre?: string
}

/**
 * Lista de lo entregado para cuando la clienta la pide antes de pagar.
 * Por fecha: cada día de entrega con sus modelos. Por modelo: la suma de todo.
 */
export function armarListaTrabajo({
  entregas,
  formato,
  conPrecios = true,
  saludo = '*CaSal · Trabajo entregado*',
  cierre = 'Gracias 🙏',
}: OpcionesLista): string {
  const fechas = [...new Set(entregas.map((e) => e.fecha))].sort()
  const desde = fechas[0]
  const hasta = fechas[fechas.length - 1]
  const encabezado = !desde
    ? []
    : desde === hasta
      ? [`Fecha: ${formatearFecha(desde)}`]
      : [`Del ${formatearFecha(desde)} al ${formatearFecha(hasta)}`]

  const porFecha: string[] = []
  if (formato !== 'modelo') {
    for (const f of fechas) {
      porFecha.push(`*${formatearDiaMes(f)}*`)
      const delDia = agruparPartidas(
        entregas.filter((e) => e.fecha === f),
        conPrecios,
      )
      porFecha.push(...delDia.map((p) => linea(p, conPrecios, false)))
    }
  }

  const todos = agruparPartidas(entregas, conPrecios)
  const porModelo: string[] = []
  if (formato !== 'fecha') {
    if (formato === 'ambos') porModelo.push('*Por modelo*')
    porModelo.push(...todos.map((p) => linea(p, conPrecios, false)))
  }

  const cuerpo = formato === 'ambos' ? [...porFecha, '', ...porModelo] : formato === 'fecha' ? porFecha : porModelo

  return [saludo, ...encabezado, '', ...cuerpo, '', lineaTotal(todos, conPrecios), '', cierre].join('\n')
}

/**
 * Enlace que abre WhatsApp con el texto listo para elegir el chat.
 * En el celular se abre la app directo (whatsapp://): el enlace web wa.me
 * redirige y en esa redirección se dañan los emojis.
 */
export function enlaceWhatsApp(texto: string, enCelular = esCelular()): string {
  const codificado = encodeURIComponent(texto)
  return enCelular ? `whatsapp://send?text=${codificado}` : `https://api.whatsapp.com/send?text=${codificado}`
}

function esCelular(): boolean {
  return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}
