// Aviso de posible lote repetido: mismo modelo, misma cantidad y mismo día.

export interface LoteComparable {
  modelo_id: string
  cantidad: number
  fecha_recojo: string
  anulado_en: string | null
  creado_por: string | null
}

export function buscarPosibleDuplicado<T extends LoteComparable>(
  nuevo: Pick<LoteComparable, 'modelo_id' | 'cantidad' | 'fecha_recojo'>,
  existentes: T[],
): T | undefined {
  return existentes.find(
    (l) =>
      l.anulado_en === null &&
      l.modelo_id === nuevo.modelo_id &&
      l.cantidad === nuevo.cantidad &&
      l.fecha_recojo === nuevo.fecha_recojo,
  )
}
