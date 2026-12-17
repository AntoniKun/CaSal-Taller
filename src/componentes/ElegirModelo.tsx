import { useState } from 'react'
import { useAviso, useDatos } from '../app/contextos'
import { crearModelo } from '../datos/consultas'
import type { Modelo } from '../datos/tipos'
import { formatearSoles, leerMonto } from '../logica/dinero'
import { MensajeError } from './Marco'

interface Props {
  modelos: Modelo[]
  elegido: string | null
  clienteId: string | null
  alElegir: (modelo: Modelo) => void
}

/** Botones de modelos (primero los más usados), búsqueda y alta de un modelo nuevo. */
export function ElegirModelo({ modelos, elegido, clienteId, alElegir }: Props) {
  const { recargar } = useDatos()
  const avisar = useAviso()
  const [busqueda, setBusqueda] = useState('')
  const [nuevo, setNuevo] = useState<{ nombre: string; tarifa: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const texto = busqueda.trim().toLocaleLowerCase('es')
  const visibles = texto ? modelos.filter((m) => m.nombre.toLocaleLowerCase('es').includes(texto)) : modelos

  async function guardarNuevo() {
    if (!nuevo) return
    const nombre = nuevo.nombre.trim()
    const tarifa = leerMonto(nuevo.tarifa)
    if (!nombre || tarifa === null) {
      setError('Escribe el nombre y la tarifa (por ejemplo, 2,50).')
      return
    }
    setGuardando(true)
    setError(null)
    try {
      const modelo = await crearModelo({ nombre, tarifa_habitual: tarifa, cliente_id: clienteId })
      avisar('Modelo guardado')
      await recargar()
      setNuevo(null)
      setBusqueda('')
      alElegir(modelo)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  if (nuevo) {
    return (
      <div className="tarjeta" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h2>Modelo nuevo</h2>
        <MensajeError texto={error} />
        <label className="campo">
          <span>Nombre</span>
          <input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} autoFocus />
        </label>
        <label className="campo">
          <span>Tarifa habitual por prenda (S/)</span>
          <input
            inputMode="decimal"
            placeholder="2,50"
            value={nuevo.tarifa}
            onChange={(e) => setNuevo({ ...nuevo, tarifa: e.target.value })}
          />
        </label>
        <div className="botones">
          <button className="boton secundario" onClick={() => setNuevo(null)} disabled={guardando}>
            Cancelar
          </button>
          <button className="boton" onClick={guardarNuevo} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar modelo'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {modelos.length > 8 && (
        <input
          type="search"
          placeholder="Buscar modelo"
          aria-label="Buscar modelo"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      )}
      <div className="opciones" role="radiogroup" aria-label="Modelo">
        {visibles.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={elegido === m.id}
            className={`opcion ${elegido === m.id ? 'elegida' : ''}`}
            onClick={() => alElegir(m)}
          >
            {m.nombre}
            <small>{formatearSoles(m.tarifa_habitual)}</small>
          </button>
        ))}
        <button
          type="button"
          className="opcion"
          onClick={() => setNuevo({ nombre: busqueda.trim(), tarifa: '' })}
        >
          + Nuevo
          <small>modelo</small>
        </button>
      </div>
      {texto && visibles.length === 0 && <p className="suave">No hay modelos con «{busqueda}».</p>}
    </div>
  )
}
