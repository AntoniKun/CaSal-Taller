import { describe, expect, it } from 'vitest'
import { camposCambiados, valorLegible } from './historial'

describe('historial', () => {
  it('lista solo los campos que cambiaron, sin los de auditoría', () => {
    const antes = { id: '1', cantidad: 60, tarifa: 2.5, nota: null, actualizado_en: null, importe: 150 }
    const despues = { id: '1', cantidad: 62, tarifa: 2.5, nota: 'ok', actualizado_en: '2026-12-17', importe: 155 }
    expect(camposCambiados(antes, despues)).toEqual([
      { campo: 'cantidad', antes: 60, despues: 62 },
      { campo: 'nota', antes: null, despues: 'ok' },
    ])
  })

  it('no inventa cambios al crear', () => {
    expect(camposCambiados(null, { id: '1' })).toEqual([])
  })

  it('muestra valores legibles', () => {
    expect(valorLegible(null)).toBe('—')
    expect(valorLegible(true)).toBe('sí')
    expect(valorLegible(2.5)).toBe('2.5')
  })
})
