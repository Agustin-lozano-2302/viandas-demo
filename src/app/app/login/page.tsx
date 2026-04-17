'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function EmployeeLoginPage() {
  const router = useRouter()
  const [dni, setDni] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: `${dni}@employee.viandascorp.internal`,
      password,
    })

    if (authError) {
      const msg = authError.message.toLowerCase()
      if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
        setError('DNI o contraseña incorrectos. Revisá que estén bien escritos.')
      } else if (msg.includes('email not confirmed')) {
        setError('Tu cuenta todavía no fue confirmada. Contactá a tu empresa.')
      } else if (msg.includes('too many requests') || msg.includes('rate limit')) {
        setError('Demasiados intentos fallidos. Esperá unos minutos e intentá de nuevo.')
      } else {
        setError('No pudimos iniciar sesión. Intentá de nuevo más tarde.')
      }
      setLoading(false)
      return
    }

    router.push('/app/menu')
    router.refresh()
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 bg-carbon">
      {/* Brand header */}
      <div className="text-center mb-6">
        <div className="flex items-center justify-center mb-2">
          <img src="/logo.svg" alt="Viandas Corp" className="w-14 h-14" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-cream leading-tight">
          viandas <span className="text-teal">corp</span>
        </h1>
        <p className="text-cream/30 text-xs uppercase tracking-widest mt-1">Alimentación Corporativa</p>
        <p className="text-cream/50 text-sm mt-2">Ingresá con tu DNI</p>
      </div>

      <div className="w-full max-w-sm bg-surface rounded-2xl p-6 border border-cream/10 shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">DNI</label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              required
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-2.5 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="12345678"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-2.5 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-3 py-2 rounded-xl text-center">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal text-carbon py-2.5 rounded-xl text-base font-semibold hover:bg-teal/80 transition-colors disabled:opacity-50 mt-1"
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="text-center text-sm text-cream/40 mt-4">
          ¿No tenés cuenta?{' '}
          <a href="/app/register" className="text-teal hover:underline">
            Registrate
          </a>
        </p>
      </div>

      <div className="flex items-center gap-1 mt-6">
        <p className="text-cream/30 text-xs uppercase tracking-widest">By</p>
        <img src="/dc-new-large.svg" alt="DC Smart" className="h-30 w-auto" />
      </div>
    </div>
  )
}
