// Exportación a CSV para las copias de seguridad.

type Valor = string | number | boolean | null | undefined

function celda(valor: Valor): string {
  if (valor === null || valor === undefined) return ''
  const texto = String(valor)
  return /[",;\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

/** Convierte filas en CSV con coma como separador. Las columnas salen de la primera fila. */
export function aCSV(filas: Record<string, Valor>[], columnas?: string[]): string {
  const cols = columnas ?? (filas[0] ? Object.keys(filas[0]) : [])
  const lineas = [cols.map(celda).join(',')]
  for (const fila of filas) lineas.push(cols.map((c) => celda(fila[c])).join(','))
  // BOM para que Excel abra bien las tildes.
  return '﻿' + lineas.join('\r\n') + '\r\n'
}
