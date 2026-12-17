import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { useSesion } from '../app/contextos'
import { Icono, type NombreIcono } from './Iconos'

interface Props {
  titulo: string
  /** Muestra la flecha para regresar. */
  volver?: boolean
  children: ReactNode
}

const SECCIONES: { ruta: string; texto: string; icono: NombreIcono; soloRevisa?: boolean }[] = [
  { ruta: '/', texto: 'Inicio', icono: 'inicio' },
  { ruta: '/lotes', texto: 'Lotes', icono: 'lotes' },
  { ruta: '/gastos', texto: 'Gastos', icono: 'gastos' },
  { ruta: '/revision', texto: 'Revisión', icono: 'revision', soloRevisa: true },
]

export function Marco({ titulo, volver = false, children }: Props) {
  const navegar = useNavigate()
  const { persona } = useSesion()

  return (
    <>
      <header className="cabecera">
        {volver ? (
          <button
            className="volver"
            aria-label="Regresar"
            onClick={() => (window.history.length > 1 ? navegar(-1) : navegar('/'))}
          >
            <Icono nombre="volver" />
          </button>
        ) : (
          <img className="monograma" src="/favicon.png" alt="" width="32" height="32" />
        )}
        <h1>{titulo}</h1>
      </header>
      <main className="contenido">{children}</main>
      <nav className="navegacion" aria-label="Secciones">
        <div>
          {SECCIONES.filter((s) => !s.soloRevisa || persona?.rol === 'revisa').map((s) => (
            <NavLink key={s.ruta} to={s.ruta} end={s.ruta === '/'}>
              <Icono nombre={s.icono} />
              <span>{s.texto}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="cargando" role="status">
      <span className="girando" aria-hidden="true" />
      {texto}
    </div>
  )
}

export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null
  return (
    <div className="mensaje-error" role="alert">
      {texto}
    </div>
  )
}
