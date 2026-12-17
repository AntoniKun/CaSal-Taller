import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Cargando, Marco } from '../componentes/Marco'
import { EditarLote } from '../pantallas/EditarLote'
import { Entrar } from '../pantallas/Entrar'
import { Inicio } from '../pantallas/Inicio'
import { Lotes } from '../pantallas/Lotes'
import { NuevoLote } from '../pantallas/NuevoLote'
import { useSesion } from './contextos'
import { ProveedorAvisos } from './ProveedorAvisos'
import { ProveedorDatos } from './ProveedorDatos'
import { ProveedorSesion } from './ProveedorSesion'

function Pendiente({ titulo }: { titulo: string }) {
  return (
    <Marco titulo={titulo} volver>
      <p className="vacio">Esta pantalla llega en el siguiente paso.</p>
    </Marco>
  )
}

function Rutas() {
  const { cargando, sesion, persona, aviso } = useSesion()

  if (cargando) return <Cargando />
  if (!sesion || !persona) return <Entrar aviso={sesion ? aviso : null} />

  return (
    <ProveedorDatos>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/lotes" element={<Lotes />} />
        <Route path="/lotes/nuevo" element={<NuevoLote />} />
        <Route path="/lotes/:id" element={<EditarLote />} />
        <Route path="/entregar" element={<Pendiente titulo="Entregar" />} />
        <Route path="/cobro" element={<Pendiente titulo="Cobro" />} />
        <Route path="/gastos" element={<Pendiente titulo="Gastos" />} />
        <Route path="/gastos/nuevo" element={<Pendiente titulo="Nuevo gasto" />} />
        <Route path="/revision" element={<Pendiente titulo="Revisión" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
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
