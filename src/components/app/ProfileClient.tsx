'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Props {
  fullName: string
  dni: string
  companyName: string
}

export function ProfileClient({ fullName, dni, companyName }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleSignOut() {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/app/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-carbon px-4 pt-14 pb-28">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <img src="/logo.svg" alt="Viandas Corp" className="w-8 h-8" />
          <span className="font-serif text-base font-bold text-cream">viandas <span className="text-teal">corp</span></span>
        </div>
      </div>
      <h1 className="text-2xl font-bold text-cream mb-8">Mi perfil</h1>

      <div className="bg-surface border border-cream/10 rounded-2xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-cream/10">
          <p className="text-xs text-cream/40 mb-1">Nombre</p>
          <p className="text-cream font-medium">{fullName}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-cream/40 mb-1">Empresa</p>
          <p className="text-cream font-medium">{companyName}</p>
        </div>
      </div>

      <button
        onClick={handleSignOut}
        disabled={loading}
        className="w-full py-3 rounded-xl text-sm font-semibold border border-terracota/40 text-terracota hover:bg-terracota/10 transition-colors disabled:opacity-50"
      >
        {loading ? 'Cerrando sesión...' : 'Cerrar sesión'}
      </button>

      <a
        href="https://dcsmart.com.ar/"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-10 flex justify-center"
      >
        <img src="/dc-new-large.svg" alt="DC Smart" className="h-24 opacity-60 hover:opacity-100 transition-opacity" />
      </a>
    </div>
  )
}
