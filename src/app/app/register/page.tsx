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
      const result = await registerEmployee(formData)
      if (result?.error) {
        setError(result.error)
      }
    })
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-6 bg-carbon">
      {/* Brand */}
      <div className="text-center mb-4">
        <img src="/logo.svg" alt="Viandas Corp" className="w-14 h-14 mx-auto mb-2" />
        <h1 className="font-serif text-2xl font-bold text-cream leading-tight">
          viandas <span className="text-teal">corp</span>
        </h1>
        <p className="text-cream/50 text-sm mt-1">Ingresá el código de tu empresa para registrarte</p>
      </div>

      <div className="w-full max-w-sm bg-surface rounded-2xl p-5 border border-cream/10 shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* DNI */}
          <div>
            <label className="block text-sm font-medium text-cream/70 mb-1">DNI</label>
            <input
              name="dni"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6,8}"
              minLength={6}
              maxLength={8}
              required
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-2.5 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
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
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-2.5 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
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
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-2.5 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal font-mono tracking-widest uppercase"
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
              className="w-full bg-carbon border border-cream/20 rounded-xl px-4 py-2.5 text-base text-cream placeholder-cream/30 focus:outline-none focus:ring-2 focus:ring-teal"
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
            disabled={isPending}
            className="w-full bg-teal text-carbon py-2.5 rounded-xl text-base font-semibold hover:bg-teal/80 transition-colors disabled:opacity-50 mt-1"
          >
            {isPending ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="text-center text-sm text-cream/40 mt-4">
          ¿Ya tenés cuenta?{' '}
          <Link href="/app/login" className="text-teal hover:underline">
            Iniciá sesión
          </Link>
        </p>
      </div>

      <div className="flex items-center gap-1 mt-4">
        <p className="text-cream/30 text-xs uppercase tracking-widest">By</p>
        <img src="/dc-new-large.svg" alt="DC Smart" className="h-30 w-auto" />
      </div>
    </div>
  )
}
