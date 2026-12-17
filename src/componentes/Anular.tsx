import { useState } from 'react'

interface Props {
  /** «lote», «gasto», «cobro». */
  que: string
  alConfirmar: (motivo: string) => Promise<void>
}

/** Botón «Anular» que pide el motivo antes de confirmar. Nada se borra: queda en el historial. */
export function Anular({ que, alConfirmar }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (!abierto) {
    return (
      <button className="boton peligro" onClick={() => setAbierto(true)}>
        Anular {que}
      </button>
    )
  }

  return (
    <div className="mensaje-pregunta">
      <strong>¿Anular este {que}?</strong>
      <span className="suave">No se borra: queda en el historial y se puede restaurar desde Revisión.</span>
      <label className="campo">
        <span>Motivo</span>
        <input value={motivo} placeholder="Por ejemplo: repetido" onChange={(e) => setMotivo(e.target.value)} autoFocus />
      </label>
      <div className="botones">
        <button className="boton secundario" onClick={() => setAbierto(false)} disabled={enviando}>
          No
        </button>
        <button
          className="boton peligro"
          disabled={enviando}
          onClick={async () => {
            setEnviando(true)
            try {
              await alConfirmar(motivo.trim())
            } finally {
              setEnviando(false)
            }
          }}
        >
          Sí, anular
        </button>
      </div>
    </div>
  )
}
