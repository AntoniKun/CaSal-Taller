import { describe, expect, it } from 'vitest'
import { agruparPorSemana, ordenarModelosPorUso, resumenSemana, ultimoPorPersona } from './derivados'

const lote = (o: Partial<Parameters<typeof resumenSemana>[0][number]>) => ({
  id: 'x',
  modelo_id: 'm1',
  cantidad: 10,
  importe: 25,
  fecha_recojo: '2026-12-17',
  estado: 'en_proceso',
  anulado_en: null,
  creado_por: 'p1',
  creado_en: '2026-12-17T15:00:00Z',
  ...o,
})

describe('resumen de la semana', () => {
  it('suma solo los lotes vigentes de esa semana (lunes a domingo)', () => {
    const lotes = [
      lote({ id: 'a', cantidad: 80, importe: 184, fecha_recojo: '2026-12-14' }),
      lote({ id: 'b', cantidad: 95, importe: 218.5, fecha_recojo: '2026-12-20' }),
      lote({ id: 'c', cantidad: 50, importe: 100, fecha_recojo: '2026-12-13' }), // domingo anterior
      lote({ id: 'd', cantidad: 70, importe: 150, anulado_en: '2026-12-17T16:00:00Z' }),
    ]
    expect(resumenSemana(lotes, '2026-12-17')).toEqual({ prendas: 175, importe: 402.5, lotes: 2 })
  })
})

describe('modelos por uso', () => {
  it('pone primero los más usados y oculta los inactivos', () => {
    const modelos = [
      { id: 'm1', nombre: 'Bermuda', activo: true },
      { id: 'm2', nombre: 'Cargo', activo: true },
      { id: 'm3', nombre: 'Antiguo', activo: false },
      { id: 'm4', nombre: 'Jogger', activo: true },
    ]
    const lotes = [lote({ modelo_id: 'm4' }), lote({ modelo_id: 'm4' }), lote({ modelo_id: 'm1' })]
    expect(ordenarModelosPorUso(modelos, lotes).map((m) => m.nombre)).toEqual(['Jogger', 'Bermuda', 'Cargo'])
  })
})

describe('último por persona', () => {
  it('toma el lote más reciente de cada persona e ignora anulados', () => {
    const lotes = [
      lote({ id: 'a', creado_por: 'p1', creado_en: '2026-12-17T10:00:00Z' }),
      lote({ id: 'b', creado_por: 'p1', creado_en: '2026-12-17T12:00:00Z' }),
      lote({ id: 'c', creado_por: 'p2', creado_en: '2026-12-17T11:00:00Z' }),
      lote({ id: 'd', creado_por: 'p2', creado_en: '2026-12-17T13:00:00Z', anulado_en: '2026-12-17T13:05:00Z' }),
    ]
    const u = ultimoPorPersona(lotes)
    expect(u.get('p1')?.id).toBe('b')
    expect(u.get('p2')?.id).toBe('c')
  })
})

describe('agrupar por semana', () => {
  it('ordena de la semana más reciente a la más antigua', () => {
    const grupos = agruparPorSemana([
      lote({ id: 'a', fecha_recojo: '2026-12-08' }),
      lote({ id: 'b', fecha_recojo: '2026-12-17' }),
      lote({ id: 'c', fecha_recojo: '2026-12-14' }),
    ])
    expect(grupos.map((g) => [g.semana, g.lotes.map((l) => l.id)])).toEqual([
      ['2026-12-14', ['b', 'c']],
      ['2026-12-07', ['a']], // el 08/12 es martes: su semana empieza el lunes 07/12
    ])
  })
})
