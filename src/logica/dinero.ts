// Montos en soles. Se calculan en céntimos para evitar errores de redondeo.

/** Convierte a céntimos enteros. */
export function aCentimos(monto: number): number {
  return Math.round(monto * 100)
}

/** Importe de un lote: cantidad × tarifa, redondeado a céntimos. */
export function calcularImporte(cantidad: number, tarifa: number): number {
  return (cantidad * aCentimos(tarifa)) / 100
}

/** Suma montos sin arrastrar decimales sueltos. */
export function sumarMontos(montos: number[]): number {
  return montos.reduce((total, m) => total + aCentimos(m), 0) / 100
}

/** «S/ 1 234,50». Coma decimal, como en la libreta y en el mensaje de entrega. */
export function formatearSoles(monto: number): string {
  const centimos = aCentimos(Math.abs(monto))
  const enteros = Math.floor(centimos / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  const decimales = (centimos % 100).toString().padStart(2, '0')
  const signo = monto < 0 && centimos > 0 ? '−' : ''
  return `${signo}S/ ${enteros},${decimales}`
}

/** Lee lo que se escribe en un campo de monto: «2,30», «2.30», «S/ 2,3». Devuelve null si no es válido. */
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/s\/|\s/gi, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null
  return Number(limpio)
}

/** Monto listo para un campo editable: «2,50». */
export function montoParaCampo(monto: number): string {
  return monto.toFixed(2).replace('.', ',')
}

/** Lee una cantidad entera positiva. */
export function leerCantidad(texto: string): number | null {
  const limpio = texto.trim()
  if (!/^\d+$/.test(limpio)) return null
  const n = Number(limpio)
  return n > 0 ? n : null
}
