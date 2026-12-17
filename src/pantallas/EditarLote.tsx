import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAviso, useDatos, useSesion } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Anular } from '../componentes/Anular'
import { Marco, MensajeError } from '../componentes/Marco'
import { actualizarLote, anularRegistro, restaurarRegistro } from '../datos/consultas'
import { ESTADOS, type EstadoLote, type Lote } from '../datos/tipos'
import { calcularImporte, formatearSoles, leerCantidad, leerMonto, montoParaCampo } from '../logica/dinero'
import { formatearFecha, haceCuanto, hoyLima } from '../logica/fechas'

export function EditarLote() {
  const { id } = useParams()
  const { lotes, cargando } = useDatos()
  const lote = lotes.find((l) => l.id === id)

  if (!lote) {
    return (
      <Marco titulo="Lote" volver>
        <p className="vacio">{cargando ? 'Cargando…' : 'No se encontró el lote.'}</p>
      </Marco>
    )
  }
  return <FormularioLote key={`${lote.id}-${lote.actualizado_en ?? ''}`} lote={lote} />
}

function FormularioLote({ lote }: { lote: Lote }) {
  const { modelos, recargar } = useDatos()
  const { persona } = useSesion()
  const nombres = useNombres()
  const avisar = useAviso()
  const navegar = useNavigate()

  const esRevisor = persona?.rol === 'revisa'
  const puedeEditar = (esRevisor || lote.creado_por === persona?.id) && lote.anulado_en === null

  const [modeloId, setModeloId] = useState(lote.modelo_id)
  const [cantidad, setCantidad] = useState(String(lote.cantidad))
  const [tarifa, setTarifa] = useState(montoParaCampo(lote.tarifa))
  const [fecha, setFecha] = useState(lote.fecha_recojo)
  const [estado, setEstado] = useState<EstadoLote>(lote.estado)
  const [fechaEntrega, setFechaEntrega] = useState(lote.fecha_entrega ?? '')
  const [nota, setNota] = useState(lote.nota ?? '')
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const cant = leerCantidad(cantidad)
  const tar = leerMonto(tarifa)
  const importe = cant !== null && tar !== null ? calcularImporte(cant, tar) : null

  async function guardar() {
    if (cant === null || tar === null) {
      setError('Revisa la cantidad y la tarifa.')
      return
    }
    if (estado !== 'en_proceso' && !fechaEntrega) {
      setError('Un lote entregado o cobrado necesita la fecha de entrega.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await actualizarLote(lote.id, {
        modelo_id: modeloId,
        cantidad: cant,
        tarifa: tar,
        fecha_recojo: fecha,
        nota: nota.trim() || null,
        ...(esRevisor ? { estado, fecha_entrega: estado === 'en_proceso' ? null : fechaEntrega } : {}),
      })
      avisar('Guardado')
      await recargar()
      navegar(-1)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  async function anular(motivo: string) {
    try {
      await anularRegistro('lotes', lote.id, motivo)
      avisar('Lote anulado')
      await recargar()
      navegar(-1)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function restaurar() {
    try {
      await restaurarRegistro('lotes', lote.id)
      avisar('Lote restaurado')
      await recargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const modelosElegibles = modelos.filter((m) => m.activo || m.id === lote.modelo_id)

  return (
    <Marco titulo={`${nombres.modelo(lote.modelo_id)} · ${lote.cantidad}`} volver>
      <MensajeError texto={error} />

      <div className="tarjeta">
        <div>
          <span className={`estado estado-${lote.estado}`}>{ESTADOS[lote.estado]}</span>{' '}
          <strong>{formatearSoles(lote.importe)}</strong>
        </div>
        <p className="suave" style={{ margin: '0.5rem 0 0' }}>
          Registró {nombres.persona(lote.creado_por)}, {haceCuanto(lote.creado_en)}.
          {lote.actualizado_en && ` Corrigió ${nombres.persona(lote.actualizado_por)}, ${haceCuanto(lote.actualizado_en)}.`}
          {lote.fecha_entrega && ` Entregado el ${formatearFecha(lote.fecha_entrega)}.`}
          {lote.fecha_aproximada && ' Fecha aproximada.'}
        </p>
        {lote.anulado_en && (
          <p className="mensaje-error" style={{ marginBottom: 0 }}>
            Anulado por {nombres.persona(lote.anulado_por)} {haceCuanto(lote.anulado_en)}
            {lote.motivo_anulacion ? `: ${lote.motivo_anulacion}` : '.'}
          </p>
        )}
      </div>

      {!puedeEditar && lote.anulado_en === null && (
        <p className="suave">Solo quien lo registró o quien revisa puede corregir este lote.</p>
      )}

      <fieldset disabled={!puedeEditar} style={{ border: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <label className="campo">
          <span>Modelo</span>
          <select value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
            {modelosElegibles.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
        </label>
        <div className="botones">
          <label className="campo">
            <span>Cantidad</span>
            <input className="numero" inputMode="numeric" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          </label>
          <label className="campo">
            <span>Tarifa (S/)</span>
            <input className="numero" inputMode="decimal" value={tarifa} onChange={(e) => setTarifa(e.target.value)} />
          </label>
        </div>
        <div className="total">
          <span>Importe</span>
          <span>{importe === null ? '—' : formatearSoles(importe)}</span>
        </div>
        <label className="campo">
          <span>Fecha de recojo</span>
          <input type="date" value={fecha} max={hoyLima()} onChange={(e) => setFecha(e.target.value)} />
        </label>
        {esRevisor && (
          <div className="botones">
            <label className="campo">
              <span>Estado</span>
              <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoLote)}>
                {(Object.keys(ESTADOS) as EstadoLote[]).map((k) => (
                  <option key={k} value={k}>
                    {ESTADOS[k]}
                  </option>
                ))}
              </select>
            </label>
            {estado !== 'en_proceso' && (
              <label className="campo">
                <span>Entrega</span>
                <input type="date" value={fechaEntrega} onChange={(e) => setFechaEntrega(e.target.value)} />
              </label>
            )}
          </div>
        )}
        <label className="campo">
          <span>Nota</span>
          <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
        </label>
        {puedeEditar && (
          <button className="boton grande" onClick={() => void guardar()} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        )}
      </fieldset>

      {puedeEditar && <Anular que="lote" alConfirmar={anular} />}
      {esRevisor && lote.anulado_en && (
        <button className="boton secundario" onClick={() => void restaurar()}>
          Restaurar lote
        </button>
      )}
    </Marco>
  )
}
