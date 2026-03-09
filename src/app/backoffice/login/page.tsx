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
      setError(error.message)
      setLoading(false)
      return
    }

    router.push('/backoffice/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-carbon">
      <div className="bg-surface rounded-2xl shadow-lg p-8 w-full max-w-sm border border-cream/10">
        <h1 className="text-2xl font-bold text-cream mb-1">Backoffice</h1>
        <p className="text-sm text-cream/50 mb-6">Ingresá con tu cuenta de administrador</p>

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
