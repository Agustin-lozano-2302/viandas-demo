import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-8 p-8 bg-carbon">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-cream">Viandas Corp</h1>
        <p className="mt-2 text-cream/60">Plataforma de gestión de viandas corporativas</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          href="/backoffice/login"
          className="px-6 py-3 bg-surface text-cream rounded-lg text-center hover:bg-surface/70 transition-colors font-medium border border-cream/10"
        >
          Backoffice
        </Link>
        <Link
          href="/app/login"
          className="px-6 py-3 bg-teal text-carbon rounded-lg text-center hover:bg-teal/80 transition-colors font-medium"
        >
          Acceso Empleados
        </Link>
      </div>
    </main>
  )
}
