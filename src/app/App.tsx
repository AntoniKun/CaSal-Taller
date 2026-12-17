import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Cargando } from '../componentes/Marco'
import { ArmarLista } from '../pantallas/ArmarLista'
import { Cobro } from '../pantallas/Cobro'
import { EditarLote } from '../pantallas/EditarLote'
import { Entrar } from '../pantallas/Entrar'
import { Entregar } from '../pantallas/Entregar'
import { Gastos } from '../pantallas/Gastos'
import { Inicio } from '../pantallas/Inicio'
import { Lotes } from '../pantallas/Lotes'
import { EditarGasto, NuevoGasto } from '../pantallas/NuevoGasto'
import { NuevoLote } from '../pantallas/NuevoLote'
import { Revision } from '../pantallas/Revision'
import { useSesion } from './contextos'
import { ProveedorAvisos } from './ProveedorAvisos'
import { ProveedorDatos } from './ProveedorDatos'
import { ProveedorSesion } from './ProveedorSesion'

/** Todas las pantallas de la app (también las usa la vista previa de desarrollo). */
export function Pantallas() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/lotes" element={<Lotes />} />
      <Route path="/lotes/nuevo" element={<NuevoLote />} />
      <Route path="/lotes/:id" element={<EditarLote />} />
      <Route path="/entregar" element={<Entregar />} />
      <Route path="/cobro" element={<Cobro />} />
      <Route path="/cobro/lista" element={<ArmarLista />} />
      <Route path="/gastos" element={<Gastos />} />
      <Route path="/gastos/nuevo" element={<NuevoGasto />} />
      <Route path="/gastos/:id" element={<EditarGasto />} />
      <Route path="/revision" element={<Revision />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function Rutas() {
  const { cargando, sesion, persona, aviso } = useSesion()

  if (cargando) return <Cargando />
  if (!sesion || !persona) return <Entrar aviso={sesion ? aviso : null} />

  return (
    <ProveedorDatos>
      <Pantallas />
    </ProveedorDatos>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <ProveedorAvisos>
        <ProveedorSesion>
          <Rutas />
        </ProveedorSesion>
      </ProveedorAvisos>
    </BrowserRouter>
  )
}
