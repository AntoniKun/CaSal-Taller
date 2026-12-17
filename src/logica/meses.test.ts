import { describe, expect, it } from 'vitest'
import { finMes, inicioMes, mesAnterior, mesSiguiente, nombreMes } from './meses'

describe('meses', () => {
  it('calcula inicio y fin, con años bisiestos', () => {
    expect(inicioMes('2026-12-17')).toBe('2026-12-01')
    expect(finMes('2026-12-01')).toBe('2026-12-31')
    expect(finMes('2028-02-01')).toBe('2028-02-29')
    expect(finMes('2027-02-01')).toBe('2027-02-28')
  })

  it('se mueve entre meses cruzando el año', () => {
    expect(mesSiguiente('2026-12-01')).toBe('2027-01-01')
    expect(mesAnterior('2027-01-01')).toBe('2026-12-01')
  })

  it('nombra el mes', () => {
    expect(nombreMes('2026-12-01')).toBe('Diciembre 2026')
  })
})
