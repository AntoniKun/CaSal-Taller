import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { useAviso, useDatos, useSesion } from '../app/contextos'
import { useNombres } from '../app/nombres'
import { Marco, MensajeError } from '../componentes/Marco'
import { cargarHistorial, crearEnCatalogo, crearModelo, exportarTabla, guardarCatalogo } from '../datos/consultas'
import type { Ambito, RegistroHistorial, Rol } from '../datos/tipos'
import { aCSV } from '../logica/csv'
import { formatearSoles, leerMonto, montoParaCampo } from '../logica/dinero'
import { haceCuanto, hoyLima } from '../logica/fechas'
import { NOMBRE_ACCION, NOMBRE_TABLA, camposCambiados, valorLegible } from '../logica/historial'

type Seccion = 'historial' | 'catalogos' | 'exportar'

export function Revision() {
  const { persona } = useSesion()
  const [seccion, setSeccion] = useState<Seccion>('historial')

  if (persona?.rol !== 'revisa') return <Navigate to="/" replace />

  return (
    <Marco titulo="Revisión">
      <div className="opciones" role="tablist">
        {(
          [
            ['historial', 'Historial'],
            ['catalogos', 'Listas'],
            ['exportar', 'Exportar'],
          ] as [Seccion, string][]
        ).map(([valor, texto]) => (
          <button
            key={valor}
            role="tab"
            aria-selected={seccion === valor}
            className={`opcion ${seccion === valor ? 'elegida' : ''}`}
            onClick={() => setSeccion(valor)}
          >
            {texto}
          </button>
        ))}
      </div>
      {seccion === 'historial' && <Historial />}
      {seccion === 'catalogos' && <Catalogos />}
      {seccion === 'exportar' && <Exportar />}
    </Marco>
  )
}

// --- Historial ----------------------------------------------------------------------

function Historial() {
  const { version } = useDatos()
  const nombres = useNombres()
  const [filas, setFilas] = useState<RegistroHistorial[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [abierto, setAbierto] = useState<number | null>(null)

  useEffect(() => {
    let activo = true
    cargarHistorial()
      .then((h) => activo && setFilas(h))
      .catch((e: Error) => activo && setError(e.message))
    return () => {
      activo = false
    }
  }, [version])

  function resumen(r: RegistroHistorial): string {
    const d = r.despues ?? {}
    switch (r.tabla) {
      case 'lotes':
        return `${nombres.modelo(String(d.modelo_id))} ${valorLegible(d.cantidad)}`
      case 'gastos':
        return `${nombres.categoria(String(d.categoria_id))?.nombre ?? ''} ${formatearSoles(Number(d.monto))}`
      case 'cobros':
        return formatearSoles(Number(d.monto))
      default:
        return d.nombre ? String(d.nombre) : ''
    }
  }

  if (error) return <MensajeError texto={error} />
  if (!filas) return <p className="vacio">Cargando…</p>

  return (
    <>
      <p className="suave">Los últimos {filas.length} cambios. Toca uno para ver el detalle.</p>
      <ul className="lista">
        {filas.map((r) => {
          const cambios = camposCambiados(r.antes, r.despues)
          return (
            <li key={r.id}>
              <button className="fila" onClick={() => setAbierto(abierto === r.id ? null : r.id)}>
                <div className="principal">
                  <div className="titulo">
                    {nombres.persona(r.persona_id)} {NOMBRE_ACCION[r.accion] ?? r.accion}{' '}
                    {NOMBRE_TABLA[r.tabla] ?? r.tabla}
                  </div>
                  <div className="suave">
                    {resumen(r)} · {haceCuanto(r.en)}
                  </div>
                  {abierto === r.id && (
                    <div style={{ marginTop: '0.5rem' }}>
                      {cambios.length > 0 ? (
                        cambios.map((c) => (
                          <div key={c.campo}>
                            <strong>{c.campo}</strong>: {valorLegible(c.antes)} → {valorLegible(c.despues)}
                          </div>
                        ))
                      ) : r.accion === 'anular' ? (
                        <div>Motivo: {valorLegible(r.despues?.motivo_anulacion)}</div>
                      ) : (
                        <div className="suave">{new Date(r.en).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</div>
                      )}
                    </div>
                  )}
                </div>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

// --- Listas editables ------------------------------------------------------------------

function Catalogos() {
  const { modelos, categorias, clientes, personas, recargar } = useDatos()
  const avisar = useAviso()
  const [error, setError] = useState<string | null>(null)
  const [editando, setEditando] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [tarifa, setTarifa] = useState('')
  const [nuevo, setNuevo] = useState<{ tipo: 'modelo' | 'categoria' | 'cliente'; ambito?: Ambito } | null>(null)

  async function hacer(accion: () => Promise<void>, mensaje = 'Guardado') {
    setError(null)
    try {
      await accion()
      avisar(mensaje)
      setEditando(null)
      setNuevo(null)
      await recargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function abrir(id: string, nombre: string, t?: number) {
    setEditando(id)
    setTexto(nombre)
    setTarifa(t === undefined ? '' : montoParaCampo(t))
  }

  const editor = (alGuardar: () => Promise<void>, conTarifa = false) => (
    <div className="tarjeta" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Nombre" autoFocus />
      {conTarifa && (
        <input inputMode="decimal" value={tarifa} placeholder="Tarifa" aria-label="Tarifa" onChange={(e) => setTarifa(e.target.value)} />
      )}
      <div className="botones">
        <button className="boton secundario" onClick={() => { setEditando(null); setNuevo(null) }}>
          Cancelar
        </button>
        <button className="boton" onClick={() => void hacer(alGuardar)}>
          Guardar
        </button>
      </div>
    </div>
  )

  const leerTarifa = () => {
    const t = leerMonto(tarifa)
    if (t === null) throw new Error('Escribe una tarifa válida, por ejemplo 2,50.')
    return t
  }
  const leerNombre = () => {
    const n = texto.trim()
    if (!n) throw new Error('Escribe el nombre.')
    return n
  }

  const predeterminado = clientes.find((c) => c.predeterminado)

  return (
    <>
      <MensajeError texto={error} />

      <section>
        <h2>Modelos</h2>
        <ul className="lista">
          {modelos.map((m) => (
            <li key={m.id}>
              {editando === m.id ? (
                editor(() => guardarCatalogo('modelos', m.id, { nombre: leerNombre(), tarifa_habitual: leerTarifa() }), true)
              ) : (
                <div className={`fila ${m.activo ? '' : 'anulada'}`}>
                  <button className="principal enlace" style={{ textAlign: 'left', textDecoration: 'none' }} onClick={() => abrir(m.id, m.nombre, m.tarifa_habitual)}>
                    <span className="titulo">{m.nombre}</span> <span className="suave">{formatearSoles(m.tarifa_habitual)}</span>
                  </button>
                  <button className="enlace" onClick={() => void hacer(() => guardarCatalogo('modelos', m.id, { activo: !m.activo }))}>
                    {m.activo ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {nuevo?.tipo === 'modelo' ? (
          editor(async () => {
            await crearModelo({ nombre: leerNombre(), tarifa_habitual: leerTarifa(), cliente_id: predeterminado?.id ?? null })
          }, true)
        ) : (
          <button className="enlace" onClick={() => { setNuevo({ tipo: 'modelo' }); setTexto(''); setTarifa('') }}>
            + Modelo
          </button>
        )}
      </section>

      {(['taller', 'casa'] as Ambito[]).map((ambito) => (
        <section key={ambito}>
          <h2>Categorías de gasto · {ambito === 'taller' ? 'Taller' : 'Casa'}</h2>
          <ul className="lista">
            {categorias
              .filter((c) => c.ambito === ambito)
              .map((c) => (
                <li key={c.id}>
                  {editando === c.id ? (
                    editor(() => guardarCatalogo('categorias_gasto', c.id, { nombre: leerNombre() }))
                  ) : (
                    <div className={`fila ${c.activo ? '' : 'anulada'}`}>
                      <button className="principal enlace" style={{ textAlign: 'left', textDecoration: 'none' }} onClick={() => abrir(c.id, c.nombre)}>
                        <span className="titulo">{c.nombre}</span>
                      </button>
                      <button className="enlace" onClick={() => void hacer(() => guardarCatalogo('categorias_gasto', c.id, { activo: !c.activo }))}>
                        {c.activo ? 'Ocultar' : 'Mostrar'}
                      </button>
                    </div>
                  )}
                </li>
              ))}
          </ul>
          {nuevo?.tipo === 'categoria' && nuevo.ambito === ambito ? (
            editor(() =>
              crearEnCatalogo('categorias_gasto', {
                ambito,
                nombre: leerNombre(),
                orden: categorias.filter((c) => c.ambito === ambito && c.nombre !== 'Otro').length + 1,
              }),
            )
          ) : (
            <button className="enlace" onClick={() => { setNuevo({ tipo: 'categoria', ambito }); setTexto('') }}>
              + Categoría
            </button>
          )}
        </section>
      ))}

      <section>
        <h2>Clientes</h2>
        <ul className="lista">
          {clientes.map((c) => (
            <li key={c.id}>
              {editando === c.id ? (
                editor(() => guardarCatalogo('clientes', c.id, { nombre: leerNombre() }))
              ) : (
                <div className={`fila ${c.activo ? '' : 'anulada'}`}>
                  <button className="principal enlace" style={{ textAlign: 'left', textDecoration: 'none' }} onClick={() => abrir(c.id, c.nombre)}>
                    <span className="titulo">{c.nombre}</span>
                    {c.predeterminado && <span className="suave"> · por defecto</span>}
                    {!c.mostrar_precios && <span className="suave"> · mensajes sin precios</span>}
                  </button>
                  <button
                    className="enlace"
                    title="Si se quitan, los mensajes de entrega y la lista van solo con modelo y cantidad"
                    onClick={() => void hacer(() => guardarCatalogo('clientes', c.id, { mostrar_precios: !c.mostrar_precios }))}
                  >
                    {c.mostrar_precios ? 'Quitar precios' : 'Mostrar precios'}
                  </button>
                  {!c.predeterminado && c.activo && (
                    <button
                      className="enlace"
                      onClick={() =>
                        void hacer(async () => {
                          if (predeterminado) await guardarCatalogo('clientes', predeterminado.id, { predeterminado: false })
                          await guardarCatalogo('clientes', c.id, { predeterminado: true })
                        })
                      }
                    >
                      Por defecto
                    </button>
                  )}
                  {!c.predeterminado && (
                    <button className="enlace" onClick={() => void hacer(() => guardarCatalogo('clientes', c.id, { activo: !c.activo }))}>
                      {c.activo ? 'Ocultar' : 'Mostrar'}
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        {nuevo?.tipo === 'cliente' ? (
          editor(() => crearEnCatalogo('clientes', { nombre: leerNombre() }))
        ) : (
          <button className="enlace" onClick={() => { setNuevo({ tipo: 'cliente' }); setTexto('') }}>
            + Cliente
          </button>
        )}
      </section>

      <section>
        <h2>Personas</h2>
        <ul className="lista">
          {personas.map((p) => (
            <li key={p.id}>
              {editando === p.id ? (
                editor(() => guardarCatalogo('personas', p.id, { nombre: leerNombre() }))
              ) : (
                <div className={`fila ${p.activo ? '' : 'anulada'}`}>
                  <button className="principal enlace" style={{ textAlign: 'left', textDecoration: 'none' }} onClick={() => abrir(p.id, p.nombre)}>
                    <span className="titulo">{p.nombre}</span>{' '}
                    <span className="suave">· {p.rol === 'revisa' ? 'revisa' : 'registra'}</span>
                  </button>
                  <select
                    aria-label={`Rol de ${p.nombre}`}
                    value={p.rol}
                    style={{ width: 'auto', fontSize: '0.9rem', padding: '0.3rem' }}
                    onChange={(e) => void hacer(() => guardarCatalogo('personas', p.id, { rol: e.target.value as Rol }))}
                  >
                    <option value="registra">Registra</option>
                    <option value="revisa">Revisa</option>
                  </select>
                  <button className="enlace" onClick={() => void hacer(() => guardarCatalogo('personas', p.id, { activo: !p.activo }))}>
                    {p.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="suave">
          Para añadir a alguien: crea su cuenta en Supabase (Authentication) y añade su fila en la tabla personas.
        </p>
      </section>
    </>
  )
}

// --- Exportar CSV ------------------------------------------------------------------------

const TABLAS = ['lotes', 'cobros', 'cobro_lotes', 'gastos', 'modelos', 'clientes', 'categorias_gasto', 'personas', 'historial']

function descargar(nombre: string, contenido: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Exportar() {
  const avisar = useAviso()
  const [trabajando, setTrabajando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function exportar(tablas: string[]) {
    setError(null)
    try {
      for (const t of tablas) {
        setTrabajando(t)
        const filas = await exportarTabla(t)
        const plano = filas.map((f) =>
          Object.fromEntries(
            Object.entries(f).map(([k, v]) => [k, v !== null && typeof v === 'object' ? JSON.stringify(v) : (v as string)]),
          ),
        )
        descargar(`casal_${t}_${hoyLima()}.csv`, aCSV(plano))
        await new Promise((r) => window.setTimeout(r, 400))
      }
      avisar(tablas.length > 1 ? 'Copias descargadas' : 'Copia descargada')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setTrabajando(null)
    }
  }

  return (
    <>
      <MensajeError texto={error} />
      <p>
        Descarga todo en archivos CSV para guardarlos cada semana en Drive. Incluye lo anulado y el historial.
      </p>
      <button className="boton grande" disabled={trabajando !== null} onClick={() => void exportar(TABLAS)}>
        {trabajando ? `Exportando ${trabajando}…` : 'Exportar todo'}
      </button>
      <ul className="lista">
        {TABLAS.map((t) => (
          <li key={t}>
            <button className="fila" disabled={trabajando !== null} onClick={() => void exportar([t])}>
              <span className="principal">{t}</span>
              <span className="suave">CSV</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
