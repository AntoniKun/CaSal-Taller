import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAviso, useDatos } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { copiarTexto } from '../app/portapapeles'
import { ElegirLotes } from '../componentes/ElegirLotes'
import { Marco } from '../componentes/Marco'
import { vigentes } from '../logica/derivados'
import { armarListaTrabajo, enlaceWhatsApp, type FormatoLista } from '../logica/mensaje'

const CLAVE_FORMATO = 'casal.formato-lista'
const FORMATOS: [FormatoLista, string][] = [
  ['ambos', 'Ambos'],
  ['fecha', 'Por fecha'],
  ['modelo', 'Por modelo'],
]

function leerFormato(): FormatoLista {
  try {
    const f = localStorage.getItem(CLAVE_FORMATO)
    if (f === 'fecha' || f === 'modelo' || f === 'ambos') return f
  } catch {
    // Sin almacenamiento: se usa el formato por defecto.
  }
  return 'ambos'
}

/**
 * Lista de lo entregado y aún no cobrado, para mandarla cuando la clienta la pide antes de pagar.
 * Solo arma el mensaje: no cambia ningún estado ni registra nada.
 */
export function ArmarLista() {
  const { lotes, clientes } = useDatos()
  const nombres = useNombres()
  const avisar = useAviso()
  const [parametros] = useSearchParams()

  const activos = clientes.filter((c) => c.activo)
  const predeterminado = activos.find((c) => c.predeterminado) ?? activos[0]
  const [clienteElegido, setClienteElegido] = useState(parametros.get('cliente') ?? '')
  const cliente = activos.find((c) => c.id === clienteElegido) ?? predeterminado
  const conPrecios = cliente?.mostrar_precios ?? true

  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [formato, setFormatoEstado] = useState<FormatoLista>(leerFormato)
  const setFormato = (f: FormatoLista) => {
    try {
      localStorage.setItem(CLAVE_FORMATO, f)
    } catch {
      // Sin almacenamiento: solo dura mientras la pantalla esté abierta.
    }
    setFormatoEstado(f)
  }

  const pendientes = vigentes(lotes)
    .filter((l) => l.estado === 'entregado' && l.cliente_id === cliente?.id)
    .sort((a, b) => ((a.fecha_entrega ?? '') < (b.fecha_entrega ?? '') ? -1 : 1))
  const elegidos = pendientes.filter((l) => marcados.has(l.id))
  const mensaje = armarListaTrabajo({
    formato,
    conPrecios,
    entregas: elegidos.map((l) => ({
      fecha: l.fecha_entrega ?? l.fecha_recojo,
      modelo: nombres.modelo(l.modelo_id),
      cantidad: l.cantidad,
      tarifa: l.tarifa,
    })),
  })
  const enlace = enlaceWhatsApp(mensaje)

  async function copiar() {
    if (await copiarTexto(mensaje)) avisar('Lista copiada')
    else avisar('No se pudo copiar. Mantén presionado el texto para copiarlo.', 'error')
  }

  return (
    <Marco titulo="Armar lista" volver>
      <p className="suave">Para mandar lo trabajado cuando la clienta pide la lista. No registra ningún cobro.</p>

      {activos.length > 1 && (
        <label className="campo">
          <span>Cliente</span>
          <select
            value={cliente?.id ?? ''}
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
          <ElegirLotes lotes={pendientes} marcados={marcados} alCambiar={setMarcados} conMonto={conPrecios} />

          <section className="campo">
            <span>Formato</span>
            <div className="opciones" role="radiogroup" aria-label="Formato">
              {FORMATOS.map(([valor, texto]) => (
                <button
                  key={valor}
                  role="radio"
                  aria-checked={formato === valor}
                  className={`opcion ${formato === valor ? 'elegida' : ''}`}
                  onClick={() => setFormato(valor)}
                >
                  {texto}
                </button>
              ))}
            </div>
          </section>

          {elegidos.length === 0 ? (
            <p className="suave">Marca los lotes que van en la lista.</p>
          ) : (
            <>
              <h2>Mensaje</h2>
              <pre className="vista-previa">{mensaje}</pre>
              <a
                className="boton grande"
                href={enlace}
                // whatsapp:// abre la app; una pestaña nueva quedaría en blanco.
                target={enlace.startsWith('http') ? '_blank' : undefined}
                rel="noreferrer"
              >
                Enviar por WhatsApp
              </a>
              <button className="boton secundario" onClick={() => void copiar()}>
                Copiar
              </button>
            </>
          )}
        </>
      )}
    </Marco>
  )
}
