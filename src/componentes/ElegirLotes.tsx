import { useState } from 'react'
import { useNombres } from '../app/nombres'
import type { Lote } from '../datos/tipos'
import { entregadosEntre } from '../logica/derivados'
import { formatearSoles } from '../logica/dinero'
import { formatearDiaMes, hoyLima } from '../logica/fechas'

interface Props {
  /** Lotes entregados y aún no cobrados, ordenados por fecha de entrega. */
  lotes: Lote[]
  marcados: Set<string>
  alCambiar: (marcados: Set<string>) => void
  /** Muestra el importe de cada lote. */
  conMonto?: boolean
}

/**
 * Elegir lotes de tres formas: todo lo pendiente, entre dos fechas de entrega o uno por uno.
 * Lo usan Cobro y Armar lista, para que el sábado se pueda cobrar justo lo de la lista del viernes.
 */
export function ElegirLotes({ lotes, marcados, alCambiar, conMonto = true }: Props) {
  const nombres = useNombres()
  const [porFechas, setPorFechas] = useState(false)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  const todos = lotes.length > 0 && lotes.every((l) => marcados.has(l.id))

  function alternar(id: string) {
    const nuevo = new Set(marcados)
    if (nuevo.has(id)) nuevo.delete(id)
    else nuevo.add(id)
    alCambiar(nuevo)
  }

  function marcarRango(d: string, h: string) {
    alCambiar(new Set(entregadosEntre(lotes, d, h).map((l) => l.id)))
  }

  return (
    <>
      <div className="botones">
        <button className="boton secundario" onClick={() => alCambiar(todos ? new Set() : new Set(lotes.map((l) => l.id)))}>
          {todos ? 'Quitar todo' : 'Todo lo pendiente'}
        </button>
        <button
          className={`boton secundario ${porFechas ? 'activo' : ''}`}
          aria-expanded={porFechas}
          onClick={() => setPorFechas(!porFechas)}
        >
          Entre fechas
        </button>
      </div>

      {porFechas && (
        <section className="tarjeta rango-fechas">
          <div className="botones">
            <label className="campo">
              <span>Desde</span>
              <input
                type="date"
                value={desde}
                max={hasta || hoyLima()}
                onChange={(e) => {
                  setDesde(e.target.value)
                  marcarRango(e.target.value, hasta)
                }}
              />
            </label>
            <label className="campo">
              <span>Hasta</span>
              <input
                type="date"
                value={hasta}
                min={desde || undefined}
                max={hoyLima()}
                onChange={(e) => {
                  setHasta(e.target.value)
                  marcarRango(desde, e.target.value)
                }}
              />
            </label>
          </div>
          <p className="suave">Se marca lo entregado en esas fechas. Puedes ajustar tocando cada lote.</p>
        </section>
      )}

      <ul className="lista">
        {lotes.map((l) => (
          <li key={l.id}>
            <button
              className={`fila ${marcados.has(l.id) ? 'marcada' : ''}`}
              role="checkbox"
              aria-checked={marcados.has(l.id)}
              onClick={() => alternar(l.id)}
            >
              <span className="casilla">{marcados.has(l.id) ? '✓' : ''}</span>
              <div className="principal">
                <div className="titulo">
                  {nombres.modelo(l.modelo_id)} · {l.cantidad}
                </div>
                <div className="suave">
                  Entregado el {l.fecha_entrega ? formatearDiaMes(l.fecha_entrega) : '—'}
                  {l.fecha_aproximada ? ' (aprox.)' : ''}
                </div>
              </div>
              {conMonto && <span className="monto">{formatearSoles(l.importe)}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
