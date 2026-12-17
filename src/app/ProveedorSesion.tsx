import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../datos/supabase'
import type { Persona } from '../datos/tipos'
import { ContextoSesion } from './contextos'

interface Cuenta {
  usuario: string
  persona: Persona | null
  aviso: string | null
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [sesionLista, setSesionLista] = useState(false)
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)

  useEffect(() => {
    let activo = true
    supabase.auth.getSession().then(({ data }) => {
      if (!activo) return
      setSesion(data.session)
      setSesionLista(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      setSesion(nueva)
      setSesionLista(true)
    })
    return () => {
      activo = false
      data.subscription.unsubscribe()
    }
  }, [])

  const usuario = sesion?.user.id
  useEffect(() => {
    if (!usuario) return
    let activo = true
    supabase
      .from('personas')
      .select('*')
      .eq('id', usuario)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!activo) return
        const persona = data as Persona | null
        if (error) setCuenta({ usuario, persona: null, aviso: 'No se pudo cargar tu cuenta. Revisa la conexión.' })
        else if (!persona || !persona.activo)
          setCuenta({ usuario, persona: null, aviso: 'Tu cuenta todavía no está activa. Pide que la activen en Revisión.' })
        else setCuenta({ usuario, persona, aviso: null })
      })
    return () => {
      activo = false
    }
  }, [usuario])

  const salir = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const cuentaActual = usuario && cuenta?.usuario === usuario ? cuenta : null
  const cargando = !sesionLista || (Boolean(usuario) && !cuentaActual)

  return (
    <ContextoSesion.Provider
      value={{
        cargando,
        sesion,
        persona: cuentaActual?.persona ?? null,
        aviso: cuentaActual?.aviso ?? null,
        salir,
      }}
    >
      {children}
    </ContextoSesion.Provider>
  )
}
