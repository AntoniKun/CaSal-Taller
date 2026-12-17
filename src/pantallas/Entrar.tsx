import { useState, type FormEvent } from 'react'
import { MensajeError } from '../componentes/Marco'
import { configurado, supabase } from '../datos/supabase'

export function Entrar({ aviso }: { aviso?: string | null }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState<string | null>(aviso ?? null)
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: clave })
    setEnviando(false)
    if (error) {
      setError(
        /invalid/i.test(error.message)
          ? 'El correo o la contraseña no coinciden.'
          : 'No se pudo entrar. Revisa la conexión e inténtalo otra vez.',
      )
    }
  }

  return (
    <form className="entrar" onSubmit={entrar}>
      <div className="marca">
        <img src="/logo-casal.png" alt="CaSal" width="200" height="155" />
        <h1>Taller</h1>
        <p className="suave">Solo se entra una vez en cada celular.</p>
      </div>
      {!configurado && <MensajeError texto="Falta configurar la conexión con Supabase (.env.local)." />}
      <MensajeError texto={error} />
      <label className="campo">
        <span>Correo</span>
        <input
          type="email"
          autoComplete="username"
          inputMode="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
      </label>
      <label className="campo">
        <span>Contraseña</span>
        <input
          type="password"
          autoComplete="current-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          required
        />
      </label>
      <button className="boton grande" disabled={enviando || !configurado}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}
