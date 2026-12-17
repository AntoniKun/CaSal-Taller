// Vista previa SOLO de desarrollo (/demo): las pantallas con datos ficticios, sin iniciar sesión.
// No entra en la versión publicada: main.tsx la carga solo cuando import.meta.env.DEV es verdadero.

import { useState } from 'react'
import { BrowserRouter } from 'react-router'
import { ana, datosEjemplo } from '../datos/ejemplo'
import { Pantallas } from './App'
import { ContextoDatos, ContextoSesion } from './contextos'
import { ProveedorAvisos } from './ProveedorAvisos'

export function VistaPrevia() {
  const [datos] = useState(datosEjemplo)
  return (
    <BrowserRouter basename="/demo">
      <ProveedorAvisos>
        <ContextoSesion.Provider
          value={{ cargando: false, sesion: null, persona: ana, aviso: null, salir: async () => {} }}
        >
          <ContextoDatos.Provider value={datos}>
            <Pantallas />
          </ContextoDatos.Provider>
        </ContextoSesion.Provider>
      </ProveedorAvisos>
    </BrowserRouter>
  )
}
