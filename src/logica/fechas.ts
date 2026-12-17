// Fechas en hora de Lima, como texto ISO «AAAA-MM-DD». La semana va de lunes a domingo.

const ZONA = 'America/Lima'

/** Fecha de hoy en Lima. */
export function hoyLima(ahora: Date = new Date()): string {
  // en-CA da el formato AAAA-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora)
}

function aUTC(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d))
}

function deUTC(fecha: Date): string {
  return fecha.toISOString().slice(0, 10)
}

export function sumarDias(fecha: string, dias: number): string {
  const f = aUTC(fecha)
  f.setUTCDate(f.getUTCDate() + dias)
  return deUTC(f)
}

/** Lunes de la semana de la fecha. */
export function inicioSemana(fecha: string): string {
  const diaSemana = aUTC(fecha).getUTCDay() // 0 = domingo
  const desdeLunes = (diaSemana + 6) % 7
  return sumarDias(fecha, -desdeLunes)
}

/** Domingo de la semana de la fecha. */
export function finSemana(fecha: string): string {
  return sumarDias(inicioSemana(fecha), 6)
}

/** «18/12/2026». */
export function formatearFecha(fecha: string): string {
  const [a, m, d] = fecha.split('-')
  return `${d}/${m}/${a}`
}

/** «18/12». */
export function formatearDiaMes(fecha: string): string {
  const [, m, d] = fecha.split('-')
  return `${d}/${m}`
}

/** «Semana del 15/12 al 21/12». */
export function etiquetaSemana(fecha: string): string {
  const inicio = inicioSemana(fecha)
  return `Semana del ${formatearDiaMes(inicio)} al ${formatearDiaMes(finSemana(inicio))}`
}

/** «hace un momento», «hace 5 min», «hace 2 h», «ayer», «hace 3 días». */
export function haceCuanto(momento: string | Date, ahora: Date = new Date()): string {
  const antes = typeof momento === 'string' ? new Date(momento) : momento
  const minutos = Math.floor((ahora.getTime() - antes.getTime()) / 60000)
  if (minutos < 1) return 'hace un momento'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24 && hoyLima(antes) === hoyLima(ahora)) return `hace ${horas} h`
  const dias = Math.round(
    (aUTC(hoyLima(ahora)).getTime() - aUTC(hoyLima(antes)).getTime()) / 86400000,
  )
  if (dias <= 1) return 'ayer'
  return `hace ${dias} días`
}
