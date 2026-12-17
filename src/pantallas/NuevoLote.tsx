import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAviso, useDatos, useSesion } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { ElegirModelo } from '../componentes/ElegirModelo'
import { Marco, MensajeError } from '../componentes/Marco'
import { buscarLotesIguales, crearLote } from '../datos/consultas'
import type { Lote, Modelo } from '../datos/tipos'
import { ordenarModelosPorUso, ultimaTarifa } from '../logica/derivados'
import { aCentimos, calcularImporte, formatearSoles, leerCantidad, leerMonto, montoParaCampo } from '../logica/dinero'
import { formatearFecha, hoyLima } from '../logica/fechas'

export function NuevoLote() {
  const { modelos, clientes, lotes, recargar } = useDatos()
  const { persona } = useSesion()
  const nombres = useNombres()
  const avisar = useAviso()
  const navegar = useNavigate()

  const activos = clientes.filter((c) => c.activo)
  const predeterminado = activos.find((c) => c.predeterminado) ?? activos[0]
  const [clienteElegido, setClienteElegido] = useState('')
  const clienteId = clienteElegido || predeterminado?.id || ''

  const ordenados = ordenarModelosPorUso(
    modelos.filter((m) => !m.cliente_id || m.cliente_id === clienteId),
    lotes,
  )

  const [modeloId, setModeloId] = useState<string | null>(null)
  const [cantidad, setCantidad] = useState('')
  const [tarifa, setTarifa] = useState('')
  const [fecha, setFecha] = useState(hoyLima())
  const [nota, setNota] = useState('')
  const [masDatos, setMasDatos] = useState(false)
  const [repetidos, setRepetidos] = useState<Lote[]>([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const campoCantidad = useRef<HTMLInputElement>(null)

  const cant = leerCantidad(cantidad)
  const tar = leerMonto(tarifa)
  const importe = cant !== null && tar !== null ? calcularImporte(cant, tar) : null
  const listo = Boolean(modeloId && clienteId && fecha && cant !== null && tar !== null)

  // Tarifa de referencia: la del último lote de ese modelo o, si no hay, la habitual.
  const modelo = modelos.find((m) => m.id === modeloId)
  const referencia = modelo ? (ultimaTarifa(modelo.id, lotes) ?? modelo.tarifa_habitual) : null
  const tarifaDistinta = tar !== null && referencia !== null && aCentimos(tar) !== aCentimos(referencia)

  function elegirModelo(m: Modelo) {
    setModeloId(m.id)
    setTarifa(montoParaCampo(ultimaTarifa(m.id, lotes) ?? m.tarifa_habitual))
    setRepetidos([])
    window.setTimeout(() => campoCantidad.current?.focus(), 50)
  }

  async function guardar(aunqueSeRepita = false) {
    if (!listo || !modeloId || cant === null || tar === null) {
      setError('Elige el modelo y escribe la cantidad.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      if (!aunqueSeRepita) {
        const iguales = await buscarLotesIguales(modeloId, cant, fecha)
        if (iguales.length > 0) {
          setRepetidos(iguales)
          return
        }
      }
      await crearLote({
        cliente_id: clienteId,
        modelo_id: modeloId,
        cantidad: cant,
        tarifa: tar,
        fecha_recojo: fecha,
        nota: nota.trim() || null,
      })
      avisar('Guardado')
      await recargar()
      navegar('/')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  const repetido = repetidos[0]
  const preguntaRepetido = repetido
    ? repetido.creado_por === persona?.id
      ? `Ya registraste ${nombres.modelo(repetido.modelo_id)} ${repetido.cantidad} el ${formatearFecha(repetido.fecha_recojo)}.`
      : `¿Ya lo registró ${nombres.persona(repetido.creado_por)}? Hay un ${nombres.modelo(repetido.modelo_id)} ${repetido.cantidad} del ${formatearFecha(repetido.fecha_recojo)}.`
    : ''

  return (
    <Marco titulo="Nuevo lote" volver>
      <MensajeError texto={error} />

      <section className="campo">
        <span>Modelo</span>
        <ElegirModelo modelos={ordenados} elegido={modeloId} clienteId={clienteId || null} alElegir={elegirModelo} />
      </section>

      <label className="campo">
        <span>Cantidad de prendas</span>
        <input
          ref={campoCantidad}
          className="numero"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="0"
          value={cantidad}
          onChange={(e) => {
            setCantidad(e.target.value)
            setRepetidos([])
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void guardar()
          }}
        />
      </label>

      <label className="campo">
        <span>Tarifa por prenda (S/)</span>
        <input inputMode="decimal" value={tarifa} placeholder="Elige un modelo" onChange={(e) => setTarifa(e.target.value)} />
      </label>
      {tarifaDistinta && modelo && referencia !== null && (
        <p className="nota-aviso" role="status">
          Es distinta a la última de {modelo.nombre} ({formatearSoles(referencia)}). Revísala antes de guardar.
        </p>
      )}
      {modelo && !tarifaDistinta && (
        <p className="suave">¿Aún no saben el precio? Deja esta tarifa y corrígela en el lote antes de entregar.</p>
      )}

      <div className="total" aria-live="polite">
        <span>Importe</span>
        <span>{importe === null ? '—' : formatearSoles(importe)}</span>
      </div>

      {masDatos ? (
        <section className="tarjeta" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <label className="campo">
            <span>Fecha de recojo</span>
            <input
              type="date"
              value={fecha}
              max={hoyLima()}
              onChange={(e) => {
                setFecha(e.target.value)
                setRepetidos([])
              }}
            />
          </label>
          {activos.length > 1 && (
            <label className="campo">
              <span>Cliente</span>
              <select
                value={clienteId}
                onChange={(e) => {
                  setClienteElegido(e.target.value)
                  setModeloId(null)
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
          <label className="campo">
            <span>Nota (opcional)</span>
            <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
          </label>
        </section>
      ) : (
        <button className="enlace" onClick={() => setMasDatos(true)}>
          Cambiar fecha{activos.length > 1 ? ', cliente' : ''} o añadir nota
        </button>
      )}

      {repetido ? (
        <div className="mensaje-pregunta" role="alert">
          <strong>{preguntaRepetido}</strong>
          <button className="boton secundario" onClick={() => navegar('/')}>
            Sí, ya está. No guardar
          </button>
          <button className="boton" onClick={() => void guardar(true)} disabled={guardando}>
            No, es otro lote. Guardar
          </button>
        </div>
      ) : (
        <button className="boton grande" onClick={() => void guardar()} disabled={!listo || guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      )}
    </Marco>
  )
}
