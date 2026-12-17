import { describe, expect, it } from 'vitest'
import { aCSV } from './csv'
import { calcularImporte, formatearSoles, leerCantidad, leerMonto, sumarMontos } from './dinero'
import { buscarPosibleDuplicado } from './duplicados'
import {
  etiquetaSemana,
  finSemana,
  formatearFecha,
  haceCuanto,
  hoyLima,
  inicioSemana,
  sumarDias,
} from './fechas'
import { agruparPartidas, armarMensajeEntrega, enlaceWhatsApp } from './mensaje'

describe('dinero', () => {
  it('calcula el importe sin errores de redondeo', () => {
    expect(calcularImporte(95, 2.3)).toBe(218.5)
    expect(calcularImporte(3, 0.1)).toBe(0.3)
    expect(calcularImporte(80, 2.3)).toBe(184)
  })

  it('suma montos con céntimos exactos', () => {
    expect(sumarMontos([0.1, 0.2])).toBe(0.3)
    expect(sumarMontos([184, 218.5])).toBe(402.5)
    expect(sumarMontos([])).toBe(0)
  })

  it('formatea en soles con coma decimal', () => {
    expect(formatearSoles(2.3)).toBe('S/ 2,30')
    expect(formatearSoles(402.5)).toBe('S/ 402,50')
    expect(formatearSoles(1234.5)).toBe('S/ 1 234,50')
    expect(formatearSoles(0)).toBe('S/ 0,00')
    expect(formatearSoles(-9)).toBe('−S/ 9,00')
  })

  it('lee montos escritos de varias formas', () => {
    expect(leerMonto('2,30')).toBe(2.3)
    expect(leerMonto('2.3')).toBe(2.3)
    expect(leerMonto('S/ 18,50')).toBe(18.5)
    expect(leerMonto('15')).toBe(15)
    expect(leerMonto('')).toBeNull()
    expect(leerMonto('2,345')).toBeNull()
    expect(leerMonto('abc')).toBeNull()
    expect(leerMonto('-3')).toBeNull()
  })

  it('lee cantidades enteras positivas', () => {
    expect(leerCantidad('80')).toBe(80)
    expect(leerCantidad(' 7 ')).toBe(7)
    expect(leerCantidad('0')).toBeNull()
    expect(leerCantidad('2.5')).toBeNull()
    expect(leerCantidad('')).toBeNull()
  })
})

describe('fechas', () => {
  it('usa la hora de Lima', () => {
    // 03:00 UTC del 18 es todavía el 17 en Lima (UTC−5).
    expect(hoyLima(new Date('2026-12-18T03:00:00Z'))).toBe('2026-12-17')
    expect(hoyLima(new Date('2026-12-18T05:00:00Z'))).toBe('2026-12-18')
  })

  it('la semana va de lunes a domingo', () => {
    // 17/12/2026 es jueves.
    expect(inicioSemana('2026-12-17')).toBe('2026-12-14')
    expect(finSemana('2026-12-17')).toBe('2026-12-20')
    expect(inicioSemana('2026-12-14')).toBe('2026-12-14')
    expect(inicioSemana('2026-12-20')).toBe('2026-12-14')
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28')
  })

  it('suma días cruzando meses y años', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('formatea fechas', () => {
    expect(formatearFecha('2026-12-18')).toBe('18/12/2026')
    expect(etiquetaSemana('2026-12-17')).toBe('Semana del 14/12 al 20/12')
  })

  it('dice hace cuánto pasó algo', () => {
    const ahora = new Date('2026-12-17T20:00:00Z') // 15:00 en Lima
    expect(haceCuanto('2026-12-17T19:59:40Z', ahora)).toBe('hace un momento')
    expect(haceCuanto('2026-12-17T19:55:00Z', ahora)).toBe('hace 5 min')
    expect(haceCuanto('2026-12-17T17:00:00Z', ahora)).toBe('hace 3 h')
    expect(haceCuanto('2026-12-16T22:00:00Z', ahora)).toBe('ayer')
    expect(haceCuanto('2026-12-14T15:00:00Z', ahora)).toBe('hace 3 días')
  })
})

describe('mensaje de entrega', () => {
  it('arma el mensaje con el formato de la especificación', () => {
    const texto = armarMensajeEntrega({
      fecha: '2026-12-18',
      partidas: [
        { modelo: 'Cargo', cantidad: 80, tarifa: 2.3 },
        { modelo: 'Jogger', cantidad: 95, tarifa: 2.3 },
      ],
    })
    expect(texto).toBe(
      [
        '*CaSal · Entrega de lote*',
        'Fecha: 18/12/2026',
        '',
        '- *Cargo*: 80 × S/ 2,30 = S/ 184,00',
        '- *Jogger*: 95 × S/ 2,30 = S/ 218,50',
        '',
        '*Total: 175 prendas · S/ 402,50*',
        '',
        'Gracias 🙏',
      ].join('\n'),
    )
  })

  it('junta lotes del mismo modelo y tarifa, pero no si la tarifa cambia', () => {
    const grupos = agruparPartidas([
      { modelo: 'Cargo', cantidad: 40, tarifa: 2.5 },
      { modelo: 'Cargo', cantidad: 20, tarifa: 2.5 },
      { modelo: 'Cargo', cantidad: 10, tarifa: 2.6 },
    ])
    expect(grupos).toEqual([
      { modelo: 'Cargo', cantidad: 60, tarifa: 2.5 },
      { modelo: 'Cargo', cantidad: 10, tarifa: 2.6 },
    ])
  })

  it('no modifica las partidas originales', () => {
    const partidas = [
      { modelo: 'Cargo', cantidad: 40, tarifa: 2.5 },
      { modelo: 'Cargo', cantidad: 20, tarifa: 2.5 },
    ]
    agruparPartidas(partidas)
    expect(partidas[0].cantidad).toBe(40)
  })

  it('crea el enlace de WhatsApp', () => {
    expect(enlaceWhatsApp('*Hola* 1 × 2', false)).toBe('https://api.whatsapp.com/send?text=*Hola*%201%20%C3%97%202')
  })

  it('en el celular abre la app directo y conserva el emoji', () => {
    expect(enlaceWhatsApp('Gracias 🙏', true)).toBe('whatsapp://send?text=Gracias%20%F0%9F%99%8F')
  })
})

describe('duplicados', () => {
  const existentes = [
    { id: 'a', modelo_id: 'm1', cantidad: 80, fecha_recojo: '2026-12-17', anulado_en: null, creado_por: 'p1' },
    { id: 'b', modelo_id: 'm2', cantidad: 80, fecha_recojo: '2026-12-17', anulado_en: '2026-12-17T10:00:00Z', creado_por: 'p2' },
  ]

  it('encuentra el mismo modelo, cantidad y día', () => {
    expect(buscarPosibleDuplicado({ modelo_id: 'm1', cantidad: 80, fecha_recojo: '2026-12-17' }, existentes)?.id).toBe('a')
  })

  it('ignora otro día, otra cantidad o lotes anulados', () => {
    expect(buscarPosibleDuplicado({ modelo_id: 'm1', cantidad: 80, fecha_recojo: '2026-12-16' }, existentes)).toBeUndefined()
    expect(buscarPosibleDuplicado({ modelo_id: 'm1', cantidad: 81, fecha_recojo: '2026-12-17' }, existentes)).toBeUndefined()
    expect(buscarPosibleDuplicado({ modelo_id: 'm2', cantidad: 80, fecha_recojo: '2026-12-17' }, existentes)).toBeUndefined()
  })
})

describe('csv', () => {
  it('escapa comillas, comas y saltos de línea', () => {
    const csv = aCSV([
      { modelo: 'Cargo', nota: 'dice "ok", listo' },
      { modelo: 'Jogger', nota: null },
    ])
    expect(csv).toBe('﻿modelo,nota\r\nCargo,"dice ""ok"", listo"\r\nJogger,\r\n')
  })

  it('respeta el orden de columnas pedido', () => {
    expect(aCSV([{ a: 1, b: 2 }], ['b', 'a'])).toBe('﻿b,a\r\n2,1\r\n')
  })
})
