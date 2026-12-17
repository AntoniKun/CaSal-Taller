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

// La entrega lista se guarda en el celular para no perderla si la página se recarga
// al volver de WhatsApp (el navegador a veces la recarga sola).
const CLAVE_ENTREGA = 'casal.entrega-lista'
const VIGENCIA_MS = 6 * 60 * 60 * 1000

function leerEntregaGuardada(): string | null {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE_ENTREGA) ?? 'null') as { mensaje: string; en: number } | null
    if (guardada && Date.now() - guardada.en < VIGENCIA_MS) return guardada.mensaje
  } catch {
    // Sin almacenamiento disponible: se sigue sin recordar.
  }
  return null
}

function guardarEntrega(mensaje: string | null) {
  try {
    if (mensaje) localStorage.setItem(CLAVE_ENTREGA, JSON.stringify({ mensaje, en: Date.now() }))
    else localStorage.removeItem(CLAVE_ENTREGA)
  } catch {
    // Sin almacenamiento disponible.
  }
}

/** Copia con la API moderna y, si no se puede (página sin https), con el método antiguo. */
async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // Se intenta el método antiguo.
  }
  const area = document.createElement('textarea')
  area.value = texto
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  area.setSelectionRange(0, texto.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

export function Entregar() {
  const { lotes, clientes, recargar } = useDatos()
  const nombres = useNombres()
  const avisar = useAviso()
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [fecha, setFecha] = useState(hoyLima())
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  /** Mensaje de la entrega ya registrada: se conserva aunque los lotes salgan de la lista. */
  const [enviado, setEnviadoEstado] = useState<string | null>(leerEntregaGuardada)
  const setEnviado = (mensaje: string | null) => {
    guardarEntrega(mensaje)
    setEnviadoEstado(mensaje)
  }

  const [clienteElegido, setClienteElegido] = useState('')

  const todosEnProceso = vigentes(lotes).filter((l) => l.estado === 'en_proceso')
  // Cada entrega es de un solo cliente: el mensaje va a quien dio esos cortes.
  const clientesConLotes = clientes.filter((c) => todosEnProceso.some((l) => l.cliente_id === c.id))
  const porDefecto = clientesConLotes.find((c) => c.predeterminado) ?? clientesConLotes[0]
  const clienteId = clientesConLotes.some((c) => c.id === clienteElegido) ? clienteElegido : (porDefecto?.id ?? '')
  const enProceso = todosEnProceso
    .filter((l) => l.cliente_id === clienteId)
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
    if (await copiarTexto(texto)) avisar('Mensaje copiado')
    else avisar('No se pudo copiar. Mantén presionado el texto para copiarlo.', 'error')
  }

  if (enviado) {
    return (
      <Marco titulo="Entrega lista" volver>
        <p>
          <strong>✓ Los lotes quedaron como entregados.</strong> Ahora envía el mensaje:
        </p>
        <pre className="vista-previa">{enviado}</pre>
        <a
          className="boton grande"
          href={enlaceWhatsApp(enviado)}
          // whatsapp:// abre la app; una pestaña nueva quedaría en blanco.
          target={enlaceWhatsApp(enviado).startsWith('http') ? '_blank' : undefined}
          rel="noreferrer"
        >
          Enviar por WhatsApp
        </a>
        <button className="boton secundario" onClick={() => void copiar(enviado)}>
          Copiar
        </button>
        <Link to="/" className="boton secundario" onClick={() => guardarEntrega(null)}>
          Listo, volver al inicio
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
          {clientesConLotes.length > 1 && (
            <label className="campo">
              <span>Cliente</span>
              <select
                value={clienteId}
                onChange={(e) => {
                  setClienteElegido(e.target.value)
                  setMarcados(new Set())
                }}
              >
                {clientesConLotes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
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
