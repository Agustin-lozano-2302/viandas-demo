import { createAdminClient } from '@/lib/supabase/admin'
import type { Dish } from '@/types'

interface SearchParams { from?: string; to?: string; company_id?: string }

export default async function ProductionPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = createAdminClient()

  const today = new Date()
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const from = params.from ?? todayISO
  const to = params.to ?? todayISO

  const [{ data: companies }, { data: dailyMenus }] = await Promise.all([
    supabase.from('companies').select('id, name').eq('active', true).order('name'),
    supabase.from('daily_menus').select(`
      id, date,
      dish:dishes(id, name, category, price),
      orders(id, employee:employees(id, full_name, company_id, company:companies(name)))
    `).gte('date', from).lte('date', to),
  ])

  const company_id = params.company_id

  // Group by dish_id across the range
  type OrderWithEmployee = { id: string; employee: { id: string; full_name: string; company_id: string; company: { name: string } | null } | null }
  const dishMap = new Map<string, { dish: Dish; orderCount: number }>()

  for (const menu of dailyMenus ?? []) {
    const dish = menu.dish as unknown as Dish
    if (!dish?.id) continue
    const orders = (menu.orders as unknown as OrderWithEmployee[]) ?? []
    const filtered = company_id
      ? orders.filter((o) => o.employee?.company_id === company_id)
      : orders
    if (!company_id || filtered.length > 0) {
      const existing = dishMap.get(dish.id)
      if (existing) {
        existing.orderCount += filtered.length
      } else {
        dishMap.set(dish.id, { dish, orderCount: filtered.length })
      }
    }
  }

  const rows = Array.from(dishMap.values()).filter((r) => r.orderCount > 0 || !company_id)
  const totalOrders = rows.reduce((sum, r) => sum + r.orderCount, 0)
  const totalRevenue = rows.reduce((sum, r) => sum + r.orderCount * (r.dish.price ?? 0), 0)

  const formatPrice = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

  return (
    <div className="max-w-4xl">
      <h1 className="text-xl font-bold text-cream mb-1">Reporte de Producción</h1>
      <p className="text-sm text-cream/50 mb-6">Pedidos confirmados por fecha</p>

      {/* Filters */}
      <form className="flex gap-4 mb-6 flex-wrap items-end">
        <div>
          <label className="block text-xs text-cream/50 mb-1">Desde</label>
          <input
            type="date"
            name="from"
            defaultValue={from}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>
        <div>
          <label className="block text-xs text-cream/50 mb-1">Hasta</label>
          <input
            type="date"
            name="to"
            defaultValue={to}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>
        <div>
          <label className="block text-xs text-cream/50 mb-1">Empresa</label>
          <select
            name="company_id"
            defaultValue={company_id ?? ''}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option value="">Todas</option>
            {(companies ?? []).map((c: { id: string; name: string }) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <button
            type="submit"
            className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors"
          >
            Filtrar
          </button>
        </div>
      </form>

      {/* Summary */}
      <div className="flex gap-4 mb-6">
        <div className="bg-surface border border-cream/10 rounded-xl px-5 py-4">
          <p className="text-xs text-cream/50">Total pedidos</p>
          <p className="text-3xl font-bold text-teal">{totalOrders}</p>
        </div>
        <div className="bg-surface border border-cream/10 rounded-xl px-5 py-4">
          <p className="text-xs text-cream/50">Platos distintos</p>
          <p className="text-3xl font-bold text-cream">{rows.length}</p>
        </div>
        <div className="bg-surface border border-cream/10 rounded-xl px-5 py-4">
          <p className="text-xs text-cream/50">Total facturado</p>
          <p className="text-3xl font-bold text-teal">{formatPrice(totalRevenue)}</p>
        </div>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="bg-surface border border-cream/10 rounded-xl py-16 text-center text-cream/30">
          Sin pedidos para este período{company_id ? ' y empresa' : ''}.
        </div>
      ) : (
        <div className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream/10">
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Plato</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Categoría</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Pedidos</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Precio unit.</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.dish.id} className={i !== rows.length - 1 ? 'border-b border-cream/10' : ''}>
                  <td className="px-5 py-4 text-cream font-medium">{row.dish.name ?? '—'}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      row.dish.category === 'MAIN'
                        ? 'bg-teal/20 text-teal'
                        : 'bg-terracota/20 text-terracota'
                    }`}>
                      {row.dish.category === 'MAIN' ? 'Principal' : 'Postre'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right text-cream font-bold">{row.orderCount}</td>
                  <td className="px-5 py-4 text-right text-cream/60">{formatPrice(row.dish.price ?? 0)}</td>
                  <td className="px-5 py-4 text-right text-cream font-semibold">{formatPrice(row.orderCount * (row.dish.price ?? 0))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-cream/10 bg-carbon/30">
                <td colSpan={2} className="px-5 py-3 text-xs text-cream/50 font-medium uppercase">Total</td>
                <td className="px-5 py-3 text-right text-teal font-bold">{totalOrders}</td>
                <td />
                <td className="px-5 py-3 text-right text-teal font-bold">{formatPrice(totalRevenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
