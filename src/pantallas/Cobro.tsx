import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAviso, useDatos, useSesion } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Anular } from '../componentes/Anular'
import { Marco, MensajeError } from '../componentes/Marco'
import { anularCobro, cargarCobros, registrarCobro } from '../datos/consultas'
import type { CobroResumen } from '../datos/tipos'
import { vigentes } from '../logica/derivados'
import { formatearSoles, leerMonto, montoParaCampo, sumarMontos } from '../logica/dinero'
import { formatearDiaMes, formatearFecha, hoyLima } from '../logica/fechas'

export function Cobro() {
  const { lotes, clientes, version, recargar } = useDatos()
  const { persona } = useSesion()
  const nombres = useNombres()
  const avisar = useAviso()
  const navegar = useNavigate()

  const activos = clientes.filter((c) => c.activo)
  const predeterminado = activos.find((c) => c.predeterminado) ?? activos[0]
  const [clienteElegido, setClienteElegido] = useState('')
  const clienteId = clienteElegido || predeterminado?.id || ''

  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [monto, setMonto] = useState('')
  const [nota, setNota] = useState('')
  const [fecha, setFecha] = useState(hoyLima())
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [cobros, setCobros] = useState<CobroResumen[]>([])
  const [abierto, setAbierto] = useState<string | null>(null)

  useEffect(() => {
    let activo = true
    cargarCobros()
      .then((c) => activo && setCobros(c))
      .catch((e: Error) => activo && setError(e.message))
    return () => {
      activo = false
    }
  }, [version])

  const pendientes = vigentes(lotes)
    .filter((l) => l.estado === 'entregado' && l.cliente_id === clienteId)
    .sort((a, b) => ((a.fecha_entrega ?? '') < (b.fecha_entrega ?? '') ? -1 : 1))
  const elegidos = pendientes.filter((l) => marcados.has(l.id))
  const calculado = sumarMontos(elegidos.map((l) => l.importe))
  const recibido = leerMonto(monto)
  const diferencia = recibido === null ? null : sumarMontos([recibido, -calculado])

  function alternar(id: string) {
    const nuevo = new Set(marcados)
    if (nuevo.has(id)) nuevo.delete(id)
    else nuevo.add(id)
    setMarcados(nuevo)
  }

  async function guardar() {
    if (elegidos.length === 0 || recibido === null) {
      setError('Marca los lotes pagados y escribe el monto recibido.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await registrarCobro({
        cliente_id: clienteId,
        monto: recibido,
        lotes: elegidos.map((l) => l.id),
        fecha,
        nota: nota.trim() || null,
      })
      avisar('Guardado')
      await recargar()
      navegar('/lotes')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  async function anular(id: string, motivo: string) {
    try {
      await anularCobro(id, motivo)
      avisar('Cobro anulado: sus lotes vuelven a «entregado»')
      setAbierto(null)
      await recargar()
      setCobros(await cargarCobros())
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <Marco titulo="Cobro" volver>
      <MensajeError texto={error} />

      {activos.length > 1 && (
        <label className="campo">
          <span>Cliente</span>
          <select
            value={clienteId}
            onChange={(e) => {
              setClienteElegido(e.target.value)
              setMarcados(new Set())
            }}
          >
            {activos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
      )}

      {pendientes.length === 0 ? (
        <p className="vacio">No hay lotes entregados por cobrar.</p>
      ) : (
        <>
          <p className="suave">Marca los lotes que se pagaron.</p>
          <ul className="lista">
            {pendientes.map((l) => (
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
                  <span className="monto">{formatearSoles(l.importe)}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="total">
            <span>Calculado</span>
            <span>{formatearSoles(calculado)}</span>
          </div>

          <label className="campo">
            <span>Monto recibido (S/)</span>
            <input
              className="numero"
              inputMode="decimal"
              placeholder="0,00"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
            />
          </label>
          {elegidos.length > 0 && (
            <button className="enlace" onClick={() => setMonto(montoParaCampo(calculado))}>
              Recibí lo calculado ({formatearSoles(calculado)})
            </button>
          )}

          {diferencia !== null && elegidos.length > 0 && (
            <div className={diferencia === 0 ? 'total' : 'mensaje-pregunta'} aria-live="polite">
              {diferencia === 0 ? (
                <>
                  <span>Diferencia</span>
                  <span>Ninguna ✓</span>
                </>
              ) : (
                <strong>
                  {diferencia < 0 ? 'Pagaron de menos' : 'Pagaron de más'}: {formatearSoles(Math.abs(diferencia))}
                </strong>
              )}
            </div>
          )}

          <label className="campo">
            <span>{diferencia ? 'Motivo de la diferencia' : 'Nota (opcional)'}</span>
            <input value={nota} onChange={(e) => setNota(e.target.value)} />
          </label>
          <label className="campo">
            <span>Fecha del pago</span>
            <input type="date" value={fecha} max={hoyLima()} onChange={(e) => setFecha(e.target.value)} />
          </label>

          <button
            className="boton grande"
            disabled={elegidos.length === 0 || recibido === null || guardando}
            onClick={() => void guardar()}
          >
            {guardando ? 'Guardando…' : 'Guardar cobro'}
          </button>
        </>
      )}

      {cobros.length > 0 && (
        <section>
          <h2>Cobros anteriores</h2>
          <ul className="lista">
            {cobros.slice(0, 20).map((c) => {
              const puede = persona?.rol === 'revisa' || c.creado_por === persona?.id
              return (
                <li key={c.id}>
                  <button
                    className={`fila ${c.anulado_en ? 'anulada' : ''}`}
                    onClick={() => setAbierto(abierto === c.id ? null : c.id)}
                  >
                    <div className="principal">
                      <div className="titulo">
                        {formatearFecha(c.fecha)} · {formatearSoles(c.monto)}
                      </div>
                      <div className="suave">
                        {c.lotes} lotes · {c.prendas} prendas · calculado {formatearSoles(c.calculado)}
                        {c.anulado_en ? ' · anulado' : ''}
                      </div>
                      {c.nota && <div className="suave">{c.nota}</div>}
                    </div>
                    {!c.anulado_en && c.diferencia !== 0 && (
                      <span className="monto" style={{ color: c.diferencia < 0 ? 'var(--rojo)' : 'var(--verde)' }}>
                        {c.diferencia > 0 ? '+' : ''}
                        {formatearSoles(c.diferencia)}
                      </span>
                    )}
                  </button>
                  {abierto === c.id && !c.anulado_en && puede && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <Anular que="cobro" alConfirmar={(motivo) => anular(c.id, motivo)} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </Marco>
  )
}
