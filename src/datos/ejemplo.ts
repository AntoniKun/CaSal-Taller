// Datos ficticios para las pruebas y la vista previa de desarrollo (/demo).

import type { EstadoDatos } from '../app/contextos'
import { hoyLima, sumarDias } from '../logica/fechas'
import type { CategoriaGasto, Lote, Persona } from './tipos'

const hoy = hoyLima()
const aud = { creado_en: new Date().toISOString(), actualizado_por: null, actualizado_en: null }

export const rosa: Persona = { id: 'p-rosa', nombre: 'Rosa', rol: 'registra', activo: true, creado_por: null, ...aud }
export const jorge: Persona = { id: 'p-jorge', nombre: 'Jorge', rol: 'registra', activo: true, creado_por: null, ...aud }
export const ana: Persona = { id: 'p-ana', nombre: 'Ana', rol: 'revisa', activo: true, creado_por: null, ...aud }

export const lote = (o: Partial<Lote>): Lote => ({
  id: 'l',
  cliente_id: 'c1',
  modelo_id: 'm1',
  cantidad: 60,
  tarifa: 2.5,
  importe: 150,
  fecha_recojo: hoy,
  fecha_entrega: null,
  fecha_aproximada: false,
  estado: 'en_proceso',
  nota: null,
  creado_por: rosa.id,
  anulado_en: null,
  anulado_por: null,
  motivo_anulacion: null,
  ...aud,
  ...o,
})

const categoria = (id: string, ambito: 'taller' | 'casa', nombre: string): CategoriaGasto => ({
  id, ambito, nombre, orden: 1, activo: true, creado_por: null, ...aud,
})

export const datosEjemplo: EstadoDatos = {
  personas: [ana, jorge, rosa],
  clientes: [{ id: 'c1', nombre: 'Cliente Demo', predeterminado: true, mostrar_precios: true, activo: true, creado_por: null, ...aud }],
  modelos: [
    { id: 'm1', nombre: 'Cargo', tarifa_habitual: 2.5, cliente_id: 'c1', activo: true, creado_por: null, ...aud },
    { id: 'm2', nombre: 'Jogger', tarifa_habitual: 2.2, cliente_id: 'c1', activo: true, creado_por: null, ...aud },
    { id: 'm3', nombre: 'Clásico', tarifa_habitual: 2.8, cliente_id: 'c1', activo: true, creado_por: null, ...aud },
  ],
  categorias: [
    categoria('g1', 'taller', 'Hilos'),
    categoria('g3', 'taller', 'Transporte'),
    categoria('g2', 'casa', 'Luz'),
  ],
  lotes: [
    lote({ id: 'l1' }),
    lote({ id: 'l2', modelo_id: 'm2', cantidad: 45, tarifa: 2.2, importe: 99, estado: 'entregado', fecha_entrega: hoy, creado_por: jorge.id }),
    lote({ id: 'l3', cantidad: 30, importe: 75, estado: 'cobrado', fecha_entrega: hoy, fecha_recojo: sumarDias(hoy, -14) }),
    lote({ id: 'l4', cantidad: 99, importe: 247.5, anulado_en: new Date().toISOString(), motivo_anulacion: 'Repetido' }),
  ],
  cargando: false,
  error: null,
  version: 0,
  recargar: async () => {},
}
