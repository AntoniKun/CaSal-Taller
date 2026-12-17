import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './estilos/app.css'

// /demo muestra las pantallas con datos ficticios, solo mientras se desarrolla.
const VistaPrevia = import.meta.env.DEV
  ? lazy(() => import('./app/VistaPrevia').then((m) => ({ default: m.VistaPrevia })))
  : null
const enDemo = VistaPrevia !== null && window.location.pathname.startsWith('/demo')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {enDemo && VistaPrevia ? (
      <Suspense fallback={null}>
        <VistaPrevia />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
