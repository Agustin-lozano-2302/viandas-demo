import { createAdminClient } from '@/lib/supabase/admin'

export default async function DashboardPage() {
  const supabase = createAdminClient()

  const today = new Date().toISOString().slice(0, 10)

  const [{ count: ordersToday }, { count: companies }, { count: employees }] = await Promise.all([
    supabase.from('orders').select('*', { count: 'exact', head: true }).eq('date', today),
    supabase.from('companies').select('*', { count: 'exact', head: true }).eq('active', true),
    supabase.from('employees').select('*', { count: 'exact', head: true }).eq('active', true),
  ])

  const stats = [
    { label: 'Pedidos hoy', value: ordersToday ?? 0, color: 'text-teal' },
    { label: 'Empresas activas', value: companies ?? 0, color: 'text-cream' },
    { label: 'Empleados activos', value: employees ?? 0, color: 'text-cream' },
  ]

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold text-cream mb-1">Dashboard</h1>
      <p className="text-cream/50 text-sm mb-8">{today}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="bg-surface rounded-xl p-6 border border-cream/10">
            <p className="text-xs text-cream/50 uppercase tracking-wide">{s.label}</p>
            <p className={`text-4xl font-bold mt-2 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-surface rounded-xl border border-cream/10 p-6">
        <p className="text-sm font-medium text-cream mb-4">Accesos rápidos</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { href: '/backoffice/menu-planner', label: 'Planificar menú de hoy' },
            { href: '/backoffice/dishes', label: 'Agregar plato' },
            { href: '/backoffice/companies', label: 'Gestionar empresas' },
            { href: '/backoffice/production', label: 'Ver reporte' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="bg-carbon rounded-lg p-4 text-sm text-cream/70 hover:text-cream hover:bg-carbon/80 transition-colors border border-cream/10 text-center"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
