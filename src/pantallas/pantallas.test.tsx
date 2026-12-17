// Cada pantalla se dibuja con datos ficticios, sin red, para detectar errores al mostrarla.

import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ContextoDatos, ContextoSesion, type EstadoDatos } from '../app/contextos'
import type { CategoriaGasto, Lote, Persona } from '../datos/tipos'
import { hoyLima, sumarDias } from '../logica/fechas'
import { Cobro } from './Cobro'
import { EditarLote } from './EditarLote'
import { Entrar } from './Entrar'
import { Entregar } from './Entregar'
import { Gastos } from './Gastos'
import { Inicio } from './Inicio'
import { Lotes } from './Lotes'
import { NuevoGasto } from './NuevoGasto'
import { NuevoLote } from './NuevoLote'
import { Revision } from './Revision'

const hoy = hoyLima()
const aud = { creado_en: new Date().toISOString(), actualizado_por: null, actualizado_en: null }

const rosa: Persona = { id: 'p-rosa', nombre: 'Rosa', rol: 'registra', activo: true, creado_por: null, ...aud }
const jorge: Persona = { id: 'p-jorge', nombre: 'Jorge', rol: 'registra', activo: true, creado_por: null, ...aud }
const ana: Persona = { id: 'p-ana', nombre: 'Ana', rol: 'revisa', activo: true, creado_por: null, ...aud }

const lote = (o: Partial<Lote>): Lote => ({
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

const datos: EstadoDatos = {
  personas: [ana, jorge, rosa],
  clientes: [{ id: 'c1', nombre: 'Cliente Demo', predeterminado: true, activo: true, creado_por: null, ...aud }],
  modelos: [
    { id: 'm1', nombre: 'Cargo', tarifa_habitual: 2.5, cliente_id: 'c1', activo: true, creado_por: null, ...aud },
    { id: 'm2', nombre: 'Jogger', tarifa_habitual: 2.2, cliente_id: 'c1', activo: true, creado_por: null, ...aud },
  ],
  categorias: [categoria('g1', 'taller', 'Hilos'), categoria('g2', 'casa', 'Luz')],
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

function dibujar(pantalla: ReactNode, ruta = '/', persona: Persona = rosa, patron = '*'): string {
  return renderToString(
    <ContextoSesion.Provider value={{ cargando: false, sesion: null, persona, aviso: null, salir: async () => {} }}>
      <ContextoDatos.Provider value={datos}>
        <MemoryRouter initialEntries={[ruta]}>
          <Routes>
            <Route path={patron} element={pantalla} />
          </Routes>
        </MemoryRouter>
      </ContextoDatos.Provider>
    </ContextoSesion.Provider>,
  )
}

/** Quita etiquetas y comentarios de React para buscar texto. */
const texto = (html: string) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('pantallas', () => {
  it('Entrar', () => {
    expect(texto(renderToString(<Entrar />))).toContain('Entrar')
  })

  it('Inicio: semana sin anulados, en proceso y lo último de cada uno', () => {
    const t = texto(dibujar(<Inicio />))
    expect(t).toContain('Hola, Rosa')
    // Semana: 60 + 45 (el cobrado es de hace dos semanas y el anulado no cuenta).
    expect(t).toContain('105 prendas')
    expect(t).toContain('S/ 249,00')
    expect(t).toContain('En proceso (1)')
    expect(t).toContain('Tú:')
    expect(t).toContain('Jorge:')
    expect(t).not.toContain('Revisión')
  })

  it('Inicio muestra Revisión solo a quien revisa', () => {
    expect(texto(dibujar(<Inicio />, '/', ana))).toContain('Revisión')
  })

  it('Nuevo lote', () => {
    const t = texto(dibujar(<NuevoLote />))
    expect(t).toContain('Cargo')
    expect(t).toContain('Jogger')
    expect(t).toContain('+ Nuevo')
    expect(t).toContain('Guardar')
  })

  it('Lotes agrupa por semana y oculta anulados', () => {
    const t = texto(dibujar(<Lotes />))
    expect(t).toContain('Semana del')
    expect(t).toContain('Mostrar anulados (1)')
    expect(t).not.toContain('Cargo · 99')
  })

  it('Editar lote: propio editable, ajeno bloqueado', () => {
    const propio = dibujar(<EditarLote />, '/lotes/l1', rosa, '/lotes/:id')
    expect(texto(propio)).toContain('Guardar cambios')
    expect(texto(propio)).toContain('Anular lote')
    const ajeno = dibujar(<EditarLote />, '/lotes/l2', rosa, '/lotes/:id')
    expect(texto(ajeno)).toContain('Solo quien lo registró')
    expect(texto(ajeno)).not.toContain('Guardar cambios')
    const revisa = dibujar(<EditarLote />, '/lotes/l2', ana, '/lotes/:id')
    expect(texto(revisa)).toContain('Guardar cambios')
    expect(texto(revisa)).toContain('Estado')
  })

  it('Editar lote anulado muestra el motivo y Restaurar para quien revisa', () => {
    const t = texto(dibujar(<EditarLote />, '/lotes/l4', ana, '/lotes/:id'))
    expect(t).toContain('Repetido')
    expect(t).toContain('Restaurar lote')
  })

  it('Entregar lista solo lotes en proceso', () => {
    const t = texto(dibujar(<Entregar />))
    expect(t).toContain('Cargo · 60')
    expect(t).not.toContain('Jogger · 45')
    expect(t).toContain('Marcar entregado')
  })

  it('Cobro lista solo lotes entregados', () => {
    const t = texto(dibujar(<Cobro />))
    expect(t).toContain('Jogger · 45')
    expect(t).not.toContain('Cargo · 60')
    expect(t).toContain('Guardar cobro')
  })

  it('Gastos y nuevo gasto', () => {
    expect(texto(dibujar(<Gastos />))).toContain('Taller')
    const t = texto(dibujar(<NuevoGasto />))
    expect(t).toContain('Taller')
    expect(t).toContain('Casa')
  })

  it('Revisión solo para quien revisa', () => {
    expect(texto(dibujar(<Revision />, '/', ana))).toContain('Historial')
    expect(texto(dibujar(<Revision />, '/', rosa))).not.toContain('Historial')
  })
})
