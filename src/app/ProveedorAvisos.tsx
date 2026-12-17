import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ContextoAvisos } from './contextos'

interface Aviso {
  texto: string
  tipo: 'ok' | 'error'
}

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const temporizador = useRef<number | undefined>(undefined)

  const avisar = useCallback((texto: string, tipo: 'ok' | 'error' = 'ok') => {
    window.clearTimeout(temporizador.current)
    setAviso({ texto, tipo })
    temporizador.current = window.setTimeout(() => setAviso(null), tipo === 'error' ? 5000 : 2200)
  }, [])

  return (
    <ContextoAvisos.Provider value={avisar}>
      {children}
      {aviso && (
        <div className={`aviso aviso-${aviso.tipo}`} role="status" aria-live="polite" onClick={() => setAviso(null)}>
          {aviso.tipo === 'ok' ? '✓ ' : ''}
          {aviso.texto}
        </div>
      )}
    </ContextoAvisos.Provider>
  )
}
