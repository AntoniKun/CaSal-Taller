import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAviso, useDatos, useSesion } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Anular } from '../componentes/Anular'
import { Marco, MensajeError } from '../componentes/Marco'
import { actualizarGasto, anularRegistro, cargarGasto, crearGasto, restaurarRegistro } from '../datos/consultas'
import type { Ambito, Gasto } from '../datos/tipos'
import { formatearSoles, leerMonto, montoParaCampo } from '../logica/dinero'
import { haceCuanto, hoyLima } from '../logica/fechas'

/** Campos de un gasto: ámbito (dos botones), categoría (botones), monto, nota y fecha. */
function CamposGasto({
  inicial,
  bloqueado = false,
  textoGuardar,
  alGuardar,
}: {
  inicial?: Gasto
  bloqueado?: boolean
  textoGuardar: string
  alGuardar: (datos: { fecha: string; categoria_id: string; monto: number; nota: string | null }) => Promise<void>
}) {
  const { categorias } = useDatos()
  const nombres = useNombres()
  const [ambito, setAmbito] = useState<Ambito | null>(
    inicial ? (nombres.categoria(inicial.categoria_id)?.ambito ?? null) : null,
  )
  const [categoriaId, setCategoriaId] = useState<string | null>(inicial?.categoria_id ?? null)
  const [monto, setMonto] = useState(inicial ? montoParaCampo(inicial.monto) : '')
  const [nota, setNota] = useState(inicial?.nota ?? '')
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoyLima())
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const campoMonto = useRef<HTMLInputElement>(null)

  const opciones = categorias.filter((c) => c.ambito === ambito && (c.activo || c.id === inicial?.categoria_id))
  const valor = leerMonto(monto)
  const listo = Boolean(categoriaId && valor !== null && valor > 0 && fecha)

  async function guardar() {
    if (!categoriaId || valor === null || valor <= 0) {
      setError('Elige la categoría y escribe el monto.')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      await alGuardar({ fecha, categoria_id: categoriaId, monto: valor, nota: nota.trim() || null })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <fieldset
      disabled={bloqueado}
      style={{ border: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}
    >
      <MensajeError texto={error} />
      <div className="botones" role="radiogroup" aria-label="Ámbito">
        {(['taller', 'casa'] as Ambito[]).map((a) => (
          <button
            key={a}
            role="radio"
            aria-checked={ambito === a}
            className={`opcion ${ambito === a ? 'elegida' : ''}`}
            style={{ minHeight: '4rem', fontSize: '1.2rem' }}
            onClick={() => {
              setAmbito(a)
              setCategoriaId(null)
            }}
          >
            {a === 'taller' ? '🧵 Taller' : '🏠 Casa'}
          </button>
        ))}
      </div>

      {ambito && (
        <div className="opciones" role="radiogroup" aria-label="Categoría">
          {opciones.map((c) => (
            <button
              key={c.id}
              role="radio"
              aria-checked={categoriaId === c.id}
              className={`opcion ${categoriaId === c.id ? 'elegida' : ''}`}
              onClick={() => {
                setCategoriaId(c.id)
                window.setTimeout(() => campoMonto.current?.focus(), 50)
              }}
            >
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      <label className="campo">
        <span>Monto (S/)</span>
        <input
          ref={campoMonto}
          className="numero"
          inputMode="decimal"
          placeholder="0,00"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void guardar()
          }}
        />
      </label>
      <label className="campo">
        <span>Nota (opcional)</span>
        <input value={nota} placeholder="Por ejemplo: ida" onChange={(e) => setNota(e.target.value)} />
      </label>
      <label className="campo">
        <span>Fecha</span>
        <input type="date" value={fecha} max={hoyLima()} onChange={(e) => setFecha(e.target.value)} />
      </label>

      {!bloqueado && (
        <button className="boton grande" disabled={!listo || guardando} onClick={() => void guardar()}>
          {guardando ? 'Guardando…' : `${textoGuardar}${valor ? ` ${formatearSoles(valor)}` : ''}`}
        </button>
      )}
    </fieldset>
  )
}

export function NuevoGasto() {
  const avisar = useAviso()
  const navegar = useNavigate()
  const { recargar } = useDatos()

  return (
    <Marco titulo="Nuevo gasto" volver>
      <CamposGasto
        textoGuardar="Guardar"
        alGuardar={async (datos) => {
          await crearGasto(datos)
          avisar('Guardado')
          void recargar()
          navegar('/gastos')
        }}
      />
    </Marco>
  )
}

export function EditarGasto() {
  const { id } = useParams()
  const { version, recargar } = useDatos()
  const { persona } = useSesion()
  const nombres = useNombres()
  const avisar = useAviso()
  const navegar = useNavigate()
  const [gasto, setGasto] = useState<Gasto | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let activo = true
    cargarGasto(id)
      .then((g) => activo && setGasto(g))
      .catch((e: Error) => activo && setError(e.message))
    return () => {
      activo = false
    }
  }, [id, version])

  if (gasto === undefined || gasto === null) {
    return (
      <Marco titulo="Gasto" volver>
        <MensajeError texto={error} />
        {!error && <p className="vacio">{gasto === null ? 'No se encontró el gasto.' : 'Cargando…'}</p>}
      </Marco>
    )
  }

  const esRevisor = persona?.rol === 'revisa'
  const puede = (esRevisor || gasto.creado_por === persona?.id) && gasto.anulado_en === null
  const cat = nombres.categoria(gasto.categoria_id)

  return (
    <Marco titulo={`${cat?.nombre ?? 'Gasto'} · ${formatearSoles(gasto.monto)}`} volver>
      <MensajeError texto={error} />
      <div className="tarjeta">
        <p className="suave" style={{ margin: 0 }}>
          Registró {nombres.persona(gasto.creado_por)}, {haceCuanto(gasto.creado_en)}.
          {gasto.actualizado_en && ` Corrigió ${nombres.persona(gasto.actualizado_por)}, ${haceCuanto(gasto.actualizado_en)}.`}
        </p>
        {gasto.anulado_en && (
          <p className="mensaje-error" style={{ marginBottom: 0 }}>
            Anulado por {nombres.persona(gasto.anulado_por)} {haceCuanto(gasto.anulado_en)}
            {gasto.motivo_anulacion ? `: ${gasto.motivo_anulacion}` : '.'}
          </p>
        )}
      </div>
      {!puede && !gasto.anulado_en && <p className="suave">Solo quien lo registró o quien revisa puede corregirlo.</p>}

      <CamposGasto
        key={`${gasto.id}-${gasto.actualizado_en ?? ''}`}
        inicial={gasto}
        bloqueado={!puede}
        textoGuardar="Guardar cambios"
        alGuardar={async (datos) => {
          await actualizarGasto(gasto.id, datos)
          avisar('Guardado')
          void recargar()
          navegar(-1)
        }}
      />

      {puede && (
        <Anular
          que="gasto"
          alConfirmar={async (motivo) => {
            try {
              await anularRegistro('gastos', gasto.id, motivo)
              avisar('Gasto anulado')
              navegar(-1)
            } catch (e) {
              setError((e as Error).message)
            }
          }}
        />
      )}
      {esRevisor && gasto.anulado_en && (
        <button
          className="boton secundario"
          onClick={async () => {
            try {
              await restaurarRegistro('gastos', gasto.id)
              avisar('Gasto restaurado')
              setGasto(await cargarGasto(gasto.id))
            } catch (e) {
              setError((e as Error).message)
            }
          }}
        >
          Restaurar gasto
        </button>
      )}
    </Marco>
  )
}
