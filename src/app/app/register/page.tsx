'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import Link from 'next/link'
import { registerEmployee } from './actions'

const REGISTER_TIPS = [
  { label: 'DNI', text: '6 a 8 dígitos, sin puntos ni guiones.' },
  { label: 'Nombre', text: 'Tu nombre completo tal como aparece en tu documento.' },
  { label: 'Código de empresa', text: 'Lo provee tu empresa al incorporarte. Letras y números, sin espacios.' },
  { label: 'Contraseña', text: 'Mínimo 6 caracteres. Podés usar letras, números y símbolos.' },
  { label: '¿Ya tenés cuenta?', text: 'No te registres de nuevo — iniciá sesión con tu DNI y contraseña.' },
]

function HelpTooltip() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  return (
    <div ref={ref} className="relative inline-flex items-center">
   

      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-7 w-64 bg-surface border border-cream/15 rounded-xl shadow-xl p-3 z-50 text-left">
          {/* arrow */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-3 h-3 bg-surface border-b border-r border-cream/15 rotate-45" />
          <p className="text-xs font-semibold text-cream/60 uppercase tracking-wider mb-2">Instrucciones</p>
          <ul className="flex flex-col gap-2">
            {REGISTER_TIPS.map((t) => (
              <li key={t.label}>
                <span className="text-xs font-semibold text-teal">{t.label}: </span>
                <span className="text-xs text-cream/60">{t.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function RegisterPage() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [isGenericError, setIsGenericError] = useState(false)

  // Errors that are generic/unexpected (show the ? helper)
  const GENERIC_ERRORS = [
    'No se pudo crear la cuenta. Intentá de nuevo.',
    'No se pudo crear el perfil. Intentá de nuevo.',
  ]

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsGenericError(false)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await registerEmployee(formData)
      if (result?.error) {
        setError(result.error)
        setIsGenericError(GENERIC_ERRORS.includes(result.error))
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
        <div className="flex items-center justify-center gap-1.5 mt-1">
          <p className="text-cream/50 text-sm">Creá tu cuenta</p>
          <HelpTooltip />
        </div>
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
            <p className="text-xs text-cream/30 mt-1">6 a 8 dígitos, sin puntos ni guiones.</p>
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
            <div className="flex items-start gap-2 bg-terracota/10 border border-terracota/30 px-3 py-2.5 rounded-xl">
              <p className="text-sm text-terracota text-center flex-1">{error}</p>
              {isGenericError && (
                <div className="shrink-0 mt-0.5">
                  <HelpTooltip />
                </div>
              )}
            </div>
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
