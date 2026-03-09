'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { registerEmployee } from './actions'

export default function RegisterPage() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        await registerEmployee(formData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error inesperado')
      }
    })
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-carbon py-10">
      {/* Brand */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-teal mb-4">
          <span className="text-carbon text-2xl font-bold">V</span>
        </div>
        <h1 className="text-3xl font-bold text-cream">Crear cuenta</h1>
        <p className="text-cream/50 mt-1 text-sm">Ingresá el código de tu empresa para registrarte</p>
      </div>

      <div className="w-full max-w-sm bg-surface rounded-2xl p-6 border border-cream/10 shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* DNI */}
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">DNI</label>
            <input
              name="dni"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              required
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-3 text-lg text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="12345678"
            />
          </div>

          {/* Full name */}
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Nombre completo</label>
            <input
              name="full_name"
              type="text"
              required
              autoComplete="name"
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-3 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="Juan García"
            />
          </div>

          {/* Company code */}
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Código de empresa</label>
            <input
              name="company_code"
              type="text"
              required
              autoCapitalize="characters"
              maxLength={8}
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-3 text-lg text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal font-mono tracking-widest uppercase"
              placeholder="ABC123"
            />
            <p className="text-xs text-cream/30 mt-1">Tu empresa te lo provee al incorporarte.</p>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Contraseña</label>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-3 text-lg text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          {/* Confirm password */}
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">Confirmá la contraseña</label>
            <input
              name="confirm_password"
              type="password"
              required
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-3 text-lg text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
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
            disabled={isPending}
            className="w-full bg-teal text-carbon py-3 rounded-xl text-base font-semibold hover:bg-teal/80 transition-colors disabled:opacity-50 mt-1"
          >
            {isPending ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="text-center text-sm text-cream/40 mt-5">
          ¿Ya tenés cuenta?{' '}
          <Link href="/app/login" className="text-teal hover:underline">
            Iniciá sesión
          </Link>
        </p>
      </div>
    </div>
  )
}
