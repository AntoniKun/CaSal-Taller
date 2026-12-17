import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { Catalogos } from '../datos/consultas'
import type { Lote, Persona } from '../datos/tipos'

// --- Sesión ----------------------------------------------------------------------

export interface EstadoSesion {
  cargando: boolean
  sesion: Session | null
  persona: Persona | null
  aviso: string | null
  salir: () => Promise<void>
}

export const ContextoSesion = createContext<EstadoSesion | null>(null)

export function useSesion(): EstadoSesion {
  const valor = useContext(ContextoSesion)
  if (!valor) throw new Error('useSesion fuera de ProveedorSesion')
  return valor
}

// --- Datos compartidos -----------------------------------------------------------

export interface EstadoDatos extends Catalogos {
  lotes: Lote[]
  cargando: boolean
  error: string | null
  /** Sube cada vez que otro celular cambia algo: las pantallas lo usan para recargar. */
  version: number
  recargar: () => Promise<void>
}

export const ContextoDatos = createContext<EstadoDatos | null>(null)

export function useDatos(): EstadoDatos {
  const valor = useContext(ContextoDatos)
  if (!valor) throw new Error('useDatos fuera de ProveedorDatos')
  return valor
}

// --- Avisos («Guardado») ---------------------------------------------------------

export type Avisar = (texto: string, tipo?: 'ok' | 'error') => void

export const ContextoAvisos = createContext<Avisar>(() => {})

export function useAviso(): Avisar {
  return useContext(ContextoAvisos)
}
