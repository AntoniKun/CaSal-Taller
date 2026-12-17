import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useDatos } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Marco, MensajeError } from '../componentes/Marco'
import { cargarGastos } from '../datos/consultas'
import type { Gasto } from '../datos/tipos'
import { vigentes } from '../logica/derivados'
import { formatearSoles, sumarMontos } from '../logica/dinero'
import { formatearDiaMes, hoyLima } from '../logica/fechas'
import { finMes, inicioMes, mesAnterior, mesSiguiente, nombreMes } from '../logica/meses'

export function Gastos() {
  const { version } = useDatos()
  const nombres = useNombres()
  const [mes, setMes] = useState(inicioMes(hoyLima()))
  const [gastos, setGastos] = useState<Gasto[]>([])
  const [cargado, setCargado] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [verAnulados, setVerAnulados] = useState(false)

  useEffect(() => {
    let activo = true
    cargarGastos(mes, finMes(mes))
      .then((g) => {
        if (!activo) return
        setGastos(g)
        setCargado(mes)
        setError(null)
      })
      .catch((e: Error) => activo && setError(e.message))
    return () => {
      activo = false
    }
  }, [mes, version])

  const validos = vigentes(gastos)
  const ambito = (g: Gasto) => nombres.categoria(g.categoria_id)?.ambito
  const totalTaller = sumarMontos(validos.filter((g) => ambito(g) === 'taller').map((g) => g.monto))
  const totalCasa = sumarMontos(validos.filter((g) => ambito(g) === 'casa').map((g) => g.monto))
  const visibles = verAnulados ? gastos : validos
  const anulados = gastos.length - validos.length
  const esMesActual = mes === inicioMes(hoyLima())

  return (
    <Marco titulo="Gastos">
      <MensajeError texto={error} />
      <div className="botones" style={{ alignItems: 'center' }}>
        <button className="boton secundario" aria-label="Mes anterior" onClick={() => setMes(mesAnterior(mes))}>
          ←
        </button>
        <h2 style={{ textAlign: 'center', margin: 0, flex: 2 }}>{nombreMes(mes)}</h2>
        <button
          className="boton secundario"
          aria-label="Mes siguiente"
          disabled={esMesActual}
          onClick={() => setMes(mesSiguiente(mes))}
        >
          →
        </button>
      </div>

      <section className="tarjeta" aria-label="Totales del mes">
        <div className="cifras">
          <div className="cifra">
            <div className="valor">{formatearSoles(totalTaller)}</div>
            <div className="etiqueta">Taller</div>
          </div>
          <div className="cifra">
            <div className="valor">{formatearSoles(totalCasa)}</div>
            <div className="etiqueta">Casa</div>
          </div>
        </div>
      </section>

      <Link to="/gastos/nuevo" className="boton grande">
        + Gasto
      </Link>

      {cargado !== mes ? (
        <p className="vacio">Cargando…</p>
      ) : visibles.length === 0 ? (
        <p className="vacio">No hay gastos en {nombreMes(mes).toLowerCase()}.</p>
      ) : (
        <ul className="lista">
          {visibles.map((g) => {
            const cat = nombres.categoria(g.categoria_id)
            return (
              <li key={g.id}>
                <Link to={`/gastos/${g.id}`} className={`fila ${g.anulado_en ? 'anulada' : ''}`}>
                  <div className="principal">
                    <div className="titulo">
                      {cat?.nombre ?? '¿?'} <span className="suave">· {cat?.ambito === 'casa' ? 'Casa' : 'Taller'}</span>
                    </div>
                    <div className="suave">
                      {formatearDiaMes(g.fecha)} · {nombres.persona(g.creado_por)}
                      {g.nota ? ` · ${g.nota}` : ''}
                      {g.anulado_en ? ' · anulado' : ''}
                    </div>
                  </div>
                  <span className="monto">{formatearSoles(g.monto)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {anulados > 0 && (
        <button className="enlace" onClick={() => setVerAnulados(!verAnulados)}>
          {verAnulados ? 'Ocultar anulados' : `Mostrar anulados (${anulados})`}
        </button>
      )}
    </Marco>
  )
}
