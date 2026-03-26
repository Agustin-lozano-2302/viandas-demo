'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function BackofficeLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Email o contraseña incorrectos.')
      setLoading(false)
      return
    }

    router.push('/backoffice/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-carbon">
           <div className='absolute right-0 bottom-0 flex justify-center items-center'>
      <p className='text-cream/30 text-xs uppercase tracking-widest mt-1'>By</p>
        <img src="/dc-new-large.svg" alt="DC Smart" className="h-32 w-auto " />
      </div>
      <div className="bg-surface rounded-2xl shadow-lg p-8 w-full max-w-sm border border-cream/10">
        <div className="text-center mb-6">
          {/* Logos side by side */}
          <div className="flex items-center justify-center gap-3 mb-3">
            <img src="/logo.svg" alt="Viandas Corp" className="w-16 h-16" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-cream leading-tight">
            viandas <span className="text-teal">corp</span>
          </h1>
          <p className="text-cream/30 text-xs uppercase tracking-widest mt-1 mb-3">Backoffice</p>
          <p className="text-sm text-cream/50">Ingresá con tu cuenta de administrador</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="admin@viandascorp.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-carbon border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal text-carbon py-2.5 rounded-lg text-sm font-semibold hover:bg-teal/80 transition-colors disabled:opacity-50 mt-1"
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}
