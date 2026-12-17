// Tipos de las tablas de Supabase (ver supabase/migrations).

export type Rol = 'registra' | 'revisa'
export type Ambito = 'taller' | 'casa'
export type EstadoLote = 'en_proceso' | 'entregado' | 'cobrado'
export type MedioPago = 'yape' | 'efectivo' | 'otro'

interface Auditoria {
  creado_por: string | null
  creado_en: string
  actualizado_por: string | null
  actualizado_en: string | null
}

interface Anulable {
  anulado_en: string | null
  anulado_por: string | null
  motivo_anulacion: string | null
}

export interface Persona extends Auditoria {
  id: string
  nombre: string
  rol: Rol
  activo: boolean
}

export interface Cliente extends Auditoria {
  id: string
  nombre: string
  predeterminado: boolean
  /** Si es falso, los mensajes para este cliente van sin precios. */
  mostrar_precios: boolean
  activo: boolean
}

export interface Modelo extends Auditoria {
  id: string
  nombre: string
  tarifa_habitual: number
  cliente_id: string | null
  activo: boolean
}

export interface CategoriaGasto extends Auditoria {
  id: string
  ambito: Ambito
  nombre: string
  orden: number
  activo: boolean
}

export interface Lote extends Auditoria, Anulable {
  id: string
  cliente_id: string
  modelo_id: string
  cantidad: number
  tarifa: number
  importe: number
  fecha_recojo: string
  fecha_entrega: string | null
  fecha_aproximada: boolean
  estado: EstadoLote
  nota: string | null
}

export interface Cobro extends Auditoria, Anulable {
  id: string
  cliente_id: string
  fecha: string
  monto: number
  nota: string | null
  medio: MedioPago
}

export interface CobroResumen {
  id: string
  cliente_id: string
  fecha: string
  monto: number
  nota: string | null
  creado_por: string | null
  creado_en: string
  anulado_en: string | null
  lotes: number
  prendas: number
  calculado: number
  diferencia: number
  medio: MedioPago
}

export interface Gasto extends Auditoria, Anulable {
  id: string
  fecha: string
  categoria_id: string
  monto: number
  nota: string | null
}

export interface RegistroHistorial {
  id: number
  tabla: string
  registro_id: string
  accion: 'crear' | 'editar' | 'anular' | 'restaurar'
  persona_id: string | null
  en: string
  antes: Record<string, unknown> | null
  despues: Record<string, unknown> | null
}

export const MEDIOS: Record<MedioPago, string> = {
  yape: 'Yape',
  efectivo: 'Efectivo',
  otro: 'Otro',
}

export const ESTADOS: Record<EstadoLote, string> = {
  en_proceso: 'En proceso',
  entregado: 'Entregado',
  cobrado: 'Cobrado',
}
