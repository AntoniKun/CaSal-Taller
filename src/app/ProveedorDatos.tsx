import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { cargarCatalogos, cargarLotes, type Catalogos } from '../datos/consultas'
import { supabase } from '../datos/supabase'
import type { Lote } from '../datos/tipos'
import { ContextoDatos } from './contextos'

const vacio: Catalogos = { personas: [], clientes: [], modelos: [], categorias: [] }

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [catalogos, setCatalogos] = useState<Catalogos>(vacio)
  const [lotes, setLotes] = useState<Lote[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const espera = useRef<number | undefined>(undefined)

  const recargar = useCallback(async () => {
    try {
      const [c, l] = await Promise.all([cargarCatalogos(), cargarLotes()])
      setCatalogos(c)
      setLotes(l)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCargando(false)
    }
  }, [])

  // Carga inicial desde la red. recargar() solo cambia el estado cuando llega la respuesta.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void recargar()
  }, [recargar])

  // Lo que registra el otro celular aparece al momento.
  useEffect(() => {
    const canal = supabase
      .channel('cambios-taller')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        window.clearTimeout(espera.current)
        espera.current = window.setTimeout(() => {
          void recargar()
          setVersion((v) => v + 1)
        }, 400)
      })
      .subscribe()
    // Al volver a la app (por ejemplo, tras bloquear el celular) se actualiza.
    const alVolver = () => {
      if (document.visibilityState === 'visible') {
        void recargar()
        setVersion((v) => v + 1)
      }
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      window.clearTimeout(espera.current)
      document.removeEventListener('visibilitychange', alVolver)
      void supabase.removeChannel(canal)
    }
  }, [recargar])

  return (
    <ContextoDatos.Provider value={{ ...catalogos, lotes, cargando, error, version, recargar }}>
      {children}
    </ContextoDatos.Provider>
  )
}
