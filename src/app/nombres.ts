import { useMemo } from 'react'
import { useDatos } from './contextos'

/** Busca nombres por id: personas, modelos, clientes y categorías. */
export function useNombres() {
  const { personas, modelos, clientes, categorias } = useDatos()
  return useMemo(() => {
    const mapa = <T extends { id: string; nombre: string }>(filas: T[]) =>
      new Map(filas.map((f) => [f.id, f.nombre]))
    const p = mapa(personas)
    const m = mapa(modelos)
    const c = mapa(clientes)
    const g = new Map(categorias.map((x) => [x.id, x]))
    return {
      persona: (id: string | null) => (id ? (p.get(id) ?? '¿?') : 'Sistema'),
      modelo: (id: string) => m.get(id) ?? '¿?',
      cliente: (id: string) => c.get(id) ?? '¿?',
      categoria: (id: string) => g.get(id),
    }
  }, [personas, modelos, clientes, categorias])
}
