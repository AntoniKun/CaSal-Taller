// Cada pantalla se dibuja con datos ficticios, sin red, para detectar errores al mostrarla.

import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ContextoDatos, ContextoSesion, type EstadoDatos } from '../app/contextos'
import { ana, datosEjemplo as datos, rosa } from '../datos/ejemplo'
import type { Persona } from '../datos/tipos'
import { ArmarLista } from './ArmarLista'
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

function dibujar(pantalla: ReactNode, ruta = '/', persona: Persona = rosa, patron = '*', conDatos: EstadoDatos = datos): string {
  return renderToString(
    <ContextoSesion.Provider value={{ cargando: false, sesion: null, persona, aviso: null, salir: async () => {} }}>
      <ContextoDatos.Provider value={conDatos}>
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

  it('Cobro: elegir por fechas, medio de pago con Yape por defecto y enlace a la lista', () => {
    const html = dibujar(<Cobro />)
    const t = texto(html)
    expect(t).toContain('Todo lo pendiente')
    expect(t).toContain('Entre fechas')
    expect(t).toContain('Armar lista para la clienta')
    expect(t).toContain('Cómo pagaron')
    expect(html).toMatch(/aria-checked="true"[^>]*>Yape</)
    expect(html).toMatch(/aria-checked="false"[^>]*>Efectivo</)
  })

  it('Armar lista: solo entregados por cobrar, con montos si el cliente muestra precios', () => {
    const t = texto(dibujar(<ArmarLista />))
    expect(t).toContain('Jogger · 45')
    expect(t).not.toContain('Cargo · 60')
    expect(t).toContain('S/ 99,00')
    expect(t).toContain('Ambos')
    expect(t).toContain('No registra ningún cobro')
  })

  it('Armar lista sin precios para el cliente que no los muestra', () => {
    const sinPrecios = { ...datos, clientes: datos.clientes.map((c) => ({ ...c, mostrar_precios: false })) }
    const t = texto(dibujar(<ArmarLista />, '/', rosa, '*', sinPrecios))
    expect(t).toContain('Jogger · 45')
    expect(t).not.toContain('S/')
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
