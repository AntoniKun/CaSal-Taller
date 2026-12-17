// Meses como el primer día «AAAA-MM-01».

const NOMBRES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export function inicioMes(fecha: string): string {
  return `${fecha.slice(0, 7)}-01`
}

export function finMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  const dias = new Date(Date.UTC(a, m, 0)).getUTCDate()
  return `${mes.slice(0, 7)}-${String(dias).padStart(2, '0')}`
}

function moverMes(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number)
  const f = new Date(Date.UTC(a, m - 1 + delta, 1))
  return f.toISOString().slice(0, 10)
}

export const mesAnterior = (mes: string) => moverMes(mes, -1)
export const mesSiguiente = (mes: string) => moverMes(mes, 1)

/** «Diciembre 2026». */
export function nombreMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  return `${NOMBRES[m - 1]} ${a}`
}
