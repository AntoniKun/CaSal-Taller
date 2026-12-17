// Mensaje de entrega con formato de WhatsApp (*negrita*).

import { calcularImporte, formatearSoles, sumarMontos } from './dinero'
import { formatearFecha } from './fechas'

export interface PartidaEntrega {
  modelo: string
  cantidad: number
  tarifa: number
}

export interface OpcionesMensaje {
  fecha: string // AAAA-MM-DD
  partidas: PartidaEntrega[]
  saludo?: string
  cierre?: string
}

/** Junta los lotes del mismo modelo y la misma tarifa en una sola línea. */
export function agruparPartidas(partidas: PartidaEntrega[]): PartidaEntrega[] {
  const grupos = new Map<string, PartidaEntrega>()
  for (const p of partidas) {
    const clave = `${p.modelo}|${p.tarifa}`
    const previa = grupos.get(clave)
    if (previa) previa.cantidad += p.cantidad
    else grupos.set(clave, { ...p })
  }
  return [...grupos.values()]
}

function formatearTarifa(tarifa: number): string {
  return formatearSoles(tarifa)
}

export function armarMensajeEntrega({
  fecha,
  partidas,
  saludo = '*CaSal · Entrega de lote*',
  cierre = 'Gracias 🙏',
}: OpcionesMensaje): string {
  const grupos = agruparPartidas(partidas)
  const lineas = grupos.map(
    (p) =>
      `- *${p.modelo}*: ${p.cantidad} × ${formatearTarifa(p.tarifa)} = ${formatearSoles(
        calcularImporte(p.cantidad, p.tarifa),
      )}`,
  )
  const prendas = grupos.reduce((t, p) => t + p.cantidad, 0)
  const total = sumarMontos(grupos.map((p) => calcularImporte(p.cantidad, p.tarifa)))

  return [
    saludo,
    `Fecha: ${formatearFecha(fecha)}`,
    '',
    ...lineas,
    '',
    `*Total: ${prendas} prendas · ${formatearSoles(total)}*`,
    '',
    cierre,
  ].join('\n')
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
