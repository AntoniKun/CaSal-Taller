import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { useSesion } from '../app/contextos'

interface Props {
  titulo: string
  /** Muestra la flecha para regresar. */
  volver?: boolean
  children: ReactNode
}

export function Marco({ titulo, volver = false, children }: Props) {
  const navegar = useNavigate()
  const { persona } = useSesion()

  return (
    <>
      <header className="cabecera">
        {volver && (
          <button
            className="volver"
            aria-label="Regresar"
            onClick={() => (window.history.length > 1 ? navegar(-1) : navegar('/'))}
          >
            ←
          </button>
        )}
        <h1>{titulo}</h1>
      </header>
      <main className="contenido">{children}</main>
      <nav className="navegacion" aria-label="Secciones">
        <div>
          <NavLink to="/" end>
            <span className="icono">🏠</span>Inicio
          </NavLink>
          <NavLink to="/lotes">
            <span className="icono">👖</span>Lotes
          </NavLink>
          <NavLink to="/gastos">
            <span className="icono">🧾</span>Gastos
          </NavLink>
          {persona?.rol === 'revisa' && (
            <NavLink to="/revision">
              <span className="icono">🔍</span>Revisión
            </NavLink>
          )}
        </div>
      </nav>
    </>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return <div className="cargando">{texto}</div>
}

export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null
  return (
    <div className="mensaje-error" role="alert">
      {texto}
    </div>
  )
}
