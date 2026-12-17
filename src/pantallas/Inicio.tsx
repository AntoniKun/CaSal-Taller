import { Link } from 'react-router'
import { useDatos, useSesion } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Icono } from '../componentes/Iconos'
import { Marco, MensajeError } from '../componentes/Marco'
import { resumenSemana, ultimoPorPersona, vigentes } from '../logica/derivados'
import { formatearSoles } from '../logica/dinero'
import { etiquetaSemana, formatearDiaMes, haceCuanto, hoyLima } from '../logica/fechas'

export function Inicio() {
  const { lotes, personas, error } = useDatos()
  const { persona, salir } = useSesion()
  const nombres = useNombres()
  const hoy = hoyLima()
  const semana = resumenSemana(lotes, hoy)
  const enProceso = vigentes(lotes).filter((l) => l.estado === 'en_proceso')
  const ultimos = ultimoPorPersona(lotes)
  const quienes = personas.filter((p) => ultimos.has(p.id))

  return (
    <Marco titulo={`Hola, ${persona?.nombre ?? ''}`}>
      <MensajeError texto={error} />

      <section className="tarjeta destacada" aria-label="Resumen de la semana">
        <h2>{etiquetaSemana(hoy)}</h2>
        <div className="cifras">
          <div className="cifra">
            <div className="valor">{semana.prendas}</div>
            <div className="etiqueta">prendas</div>
          </div>
          <div className="cifra">
            <div className="valor">{formatearSoles(semana.importe)}</div>
            <div className="etiqueta">importe bruto</div>
          </div>
        </div>
      </section>

      <Link to="/lotes/nuevo" className="boton grande">
        <Icono nombre="mas" tam={28} /> Lote
      </Link>
      <div className="botones">
        <Link to="/entregar" className="boton secundario">
          <Icono nombre="entregar" /> Entregar
        </Link>
        <Link to="/gastos/nuevo" className="boton secundario">
          <Icono nombre="mas" /> Gasto
        </Link>
      </div>

      {quienes.length > 0 && (
        <section aria-label="Lo último que registró cada uno">
          <h2>Lo último</h2>
          <ul className="lista">
            {quienes.map((p) => {
              const l = ultimos.get(p.id)!
              return (
                <li key={p.id} className="fila">
                  <div className="principal">
                    <span className="titulo">{p.id === persona?.id ? 'Tú' : p.nombre}:</span>{' '}
                    {nombres.modelo(l.modelo_id)} {l.cantidad}
                  </div>
                  <span className="suave">{haceCuanto(l.creado_en)}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section aria-label="Lotes en proceso">
        <h2>En proceso ({enProceso.length})</h2>
        {enProceso.length === 0 ? (
          <p className="vacio">No hay lotes en proceso.</p>
        ) : (
          <ul className="lista">
            {enProceso.map((l) => (
              <li key={l.id}>
                <Link to={`/lotes/${l.id}`} className="fila">
                  <div className="principal">
                    <div className="titulo">
                      {nombres.modelo(l.modelo_id)} · {l.cantidad}
                    </div>
                    <div className="suave">
                      Recogido el {formatearDiaMes(l.fecha_recojo)} · {nombres.persona(l.creado_por)}
                    </div>
                  </div>
                  <span className="monto">{formatearSoles(l.importe)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        className="enlace"
        onClick={() => {
          if (window.confirm('¿Cerrar la sesión en este celular? Tendrás que volver a escribir la contraseña.')) {
            void salir()
          }
        }}
      >
        Cerrar sesión
      </button>
    </Marco>
  )
}
