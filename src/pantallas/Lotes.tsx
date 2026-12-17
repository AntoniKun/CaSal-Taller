import { useState } from 'react'
import { Link } from 'react-router'
import { useDatos } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Icono } from '../componentes/Iconos'
import { Marco, MensajeError } from '../componentes/Marco'
import { ESTADOS, type EstadoLote } from '../datos/tipos'
import { agruparPorSemana, vigentes } from '../logica/derivados'
import { formatearSoles, sumarMontos } from '../logica/dinero'
import { etiquetaSemana, formatearDiaMes } from '../logica/fechas'

type Filtro = 'todos' | EstadoLote

const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'en_proceso', texto: 'En proceso' },
  { valor: 'entregado', texto: 'Entregados' },
  { valor: 'cobrado', texto: 'Cobrados' },
]

export function Lotes() {
  const { lotes, error } = useDatos()
  const nombres = useNombres()
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [verAnulados, setVerAnulados] = useState(false)

  const visibles = lotes.filter(
    (l) => (verAnulados || l.anulado_en === null) && (filtro === 'todos' || l.estado === filtro),
  )
  const semanas = agruparPorSemana(visibles)
  const anulados = lotes.filter((l) => l.anulado_en !== null).length

  return (
    <Marco titulo="Lotes">
      <MensajeError texto={error} />
      <div className="botones">
        <Link to="/entregar" className="boton secundario">
          <Icono nombre="entregar" /> Entregar
        </Link>
        <Link to="/cobro" className="boton secundario">
          <Icono nombre="cobro" /> Cobro
        </Link>
      </div>
      <Link to="/lotes/nuevo" className="boton">
        <Icono nombre="mas" /> Lote
      </Link>

      <div className="opciones" role="radiogroup" aria-label="Filtrar por estado">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            role="radio"
            aria-checked={filtro === f.valor}
            className={`opcion ${filtro === f.valor ? 'elegida' : ''}`}
            onClick={() => setFiltro(f.valor)}
          >
            {f.texto}
          </button>
        ))}
      </div>

      {semanas.length === 0 && <p className="vacio">No hay lotes para mostrar.</p>}

      {semanas.map(({ semana, lotes: deLaSemana }) => {
        const validos = vigentes(deLaSemana)
        return (
          <section key={semana}>
            <div className="semana">
              <h2>{etiquetaSemana(semana)}</h2>
              <span className="suave">
                {validos.reduce((t, l) => t + l.cantidad, 0)} prendas ·{' '}
                {formatearSoles(sumarMontos(validos.map((l) => l.importe)))}
              </span>
            </div>
            <ul className="lista">
              {deLaSemana.map((l) => (
                <li key={l.id}>
                  <Link to={`/lotes/${l.id}`} className={`fila ${l.anulado_en ? 'anulada' : ''}`}>
                    <div className="principal">
                      <div className="titulo">
                        {nombres.modelo(l.modelo_id)} · {l.cantidad}
                      </div>
                      <div className="suave">
                        {formatearDiaMes(l.fecha_recojo)}
                        {l.fecha_aproximada ? ' (aprox.)' : ''} · {nombres.persona(l.creado_por)}
                        {l.anulado_en ? ' · anulado' : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="monto">{formatearSoles(l.importe)}</div>
                      <span className={`estado estado-${l.estado}`}>{ESTADOS[l.estado]}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {anulados > 0 && (
        <button className="enlace" onClick={() => setVerAnulados(!verAnulados)}>
          {verAnulados ? 'Ocultar anulados' : `Mostrar anulados (${anulados})`}
        </button>
      )}
      <p className="suave">Se muestran las últimas 12 semanas y todo lo que falta cobrar.</p>
    </Marco>
  )
}
