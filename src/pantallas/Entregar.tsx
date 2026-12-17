import { useState } from 'react'
import { Link } from 'react-router'
import { useAviso, useDatos } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Marco, MensajeError } from '../componentes/Marco'
import { entregarLotes } from '../datos/consultas'
import { vigentes } from '../logica/derivados'
import { calcularImporte, formatearSoles, sumarMontos } from '../logica/dinero'
import { formatearDiaMes, hoyLima } from '../logica/fechas'
import { armarMensajeEntrega, enlaceWhatsApp } from '../logica/mensaje'

export function Entregar() {
  const { lotes, recargar } = useDatos()
  const nombres = useNombres()
  const avisar = useAviso()
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [fecha, setFecha] = useState(hoyLima())
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  /** Mensaje de la entrega ya registrada: se conserva aunque los lotes salgan de la lista. */
  const [enviado, setEnviado] = useState<string | null>(null)

  const enProceso = vigentes(lotes)
    .filter((l) => l.estado === 'en_proceso')
    .sort((a, b) => (a.fecha_recojo < b.fecha_recojo ? -1 : 1))
  const elegidos = enProceso.filter((l) => marcados.has(l.id))
  const mensaje = armarMensajeEntrega({
    fecha,
    partidas: elegidos.map((l) => ({ modelo: nombres.modelo(l.modelo_id), cantidad: l.cantidad, tarifa: l.tarifa })),
  })
  const prendas = elegidos.reduce((t, l) => t + l.cantidad, 0)
  const total = sumarMontos(elegidos.map((l) => calcularImporte(l.cantidad, l.tarifa)))

  function alternar(id: string) {
    const nuevo = new Set(marcados)
    if (nuevo.has(id)) nuevo.delete(id)
    else nuevo.add(id)
    setMarcados(nuevo)
  }

  async function marcarEntregado() {
    if (elegidos.length === 0) return
    if (elegidos.some((l) => l.fecha_recojo > fecha)) {
      setError('La fecha de entrega no puede ser anterior a la de recojo.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await entregarLotes(
        elegidos.map((l) => l.id),
        fecha,
      )
      setEnviado(mensaje)
      setMarcados(new Set())
      avisar('Guardado: lotes entregados')
      await recargar()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
      avisar('Mensaje copiado')
    } catch {
      avisar('No se pudo copiar. Mantén presionado el texto para copiarlo.', 'error')
    }
  }

  if (enviado) {
    return (
      <Marco titulo="Entrega lista" volver>
        <p>
          <strong>✓ Los lotes quedaron como entregados.</strong> Ahora envía el mensaje:
        </p>
        <pre className="vista-previa">{enviado}</pre>
        <a className="boton grande" href={enlaceWhatsApp(enviado)} target="_blank" rel="noreferrer">
          Enviar por WhatsApp
        </a>
        <button className="boton secundario" onClick={() => void copiar(enviado)}>
          Copiar
        </button>
        <Link to="/" className="boton secundario">
          Volver al inicio
        </Link>
      </Marco>
    )
  }

  return (
    <Marco titulo="Entregar" volver>
      <MensajeError texto={error} />
      {enProceso.length === 0 ? (
        <p className="vacio">No hay lotes en proceso para entregar.</p>
      ) : (
        <>
          <p className="suave">Marca los lotes terminados.</p>
          <ul className="lista">
            {enProceso.map((l) => (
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
                    <div className="suave">Recogido el {formatearDiaMes(l.fecha_recojo)}</div>
                  </div>
                  <span className="monto">{formatearSoles(l.importe)}</span>
                </button>
              </li>
            ))}
          </ul>
          {enProceso.length > 1 && (
            <button
              className="enlace"
              onClick={() =>
                setMarcados(marcados.size === enProceso.length ? new Set() : new Set(enProceso.map((l) => l.id)))
              }
            >
              {marcados.size === enProceso.length ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
          )}

          <label className="campo">
            <span>Fecha de entrega</span>
            <input
              type="date"
              value={fecha}
              min={elegidos.reduce((m, l) => (l.fecha_recojo > m ? l.fecha_recojo : m), '')}
              max={hoyLima()}
              onChange={(e) => setFecha(e.target.value)}
            />
          </label>

          {elegidos.length > 0 && (
            <>
              <div className="total">
                <span>{prendas} prendas</span>
                <span>{formatearSoles(total)}</span>
              </div>
              <h2>Mensaje</h2>
              <pre className="vista-previa">{mensaje}</pre>
            </>
          )}

          <button className="boton grande" disabled={elegidos.length === 0 || guardando} onClick={() => void marcarEntregado()}>
            {guardando ? 'Guardando…' : 'Marcar entregado'}
          </button>
          <p className="suave">Después podrás enviar el mensaje por WhatsApp o copiarlo.</p>
        </>
      )}
    </Marco>
  )
}
