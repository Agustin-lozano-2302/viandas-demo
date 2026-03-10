import { createAdminClient } from '@/lib/supabase/admin'
import type { Dish } from '@/types'

interface SearchParams { date?: string; company_id?: string }

export default async function ProductionPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = createAdminClient()

  const today = new Date()
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const date = params.date ?? todayISO

  const [{ data: companies }, { data: dailyMenus }] = await Promise.all([
    supabase.from('companies').select('id, name').eq('active', true).order('name'),
    supabase.from('daily_menus').select(`
      id, date, stock_limit,
      dish:dishes(id, name, category, price),
      orders(id, employee:employees(id, full_name, company_id, company:companies(name)))
    `).eq('date', date),
  ])

  // Filter by company if selected
  const company_id = params.company_id
  const rows = (dailyMenus ?? []).map((menu) => {
    const dish = menu.dish as unknown as Dish
    type OrderWithEmployee = { id: string; employee: { id: string; full_name: string; company_id: string; company: { name: string } | null } | null }
    const orders = (menu.orders as unknown as OrderWithEmployee[]) ?? []
    const filtered = company_id
      ? orders.filter((o) => o.employee?.company_id === company_id)
      : orders
    return { ...menu, dish, orders: filtered }
  }).filter((r) => r.orders.length > 0 || !company_id)

  const totalOrders = rows.reduce((sum, r) => sum + r.orders.length, 0)

  return (
    <div className="max-w-4xl">
      <h1 className="text-xl font-bold text-cream mb-1">Reporte de Producción</h1>
      <p className="text-sm text-cream/50 mb-6">Pedidos confirmados por fecha</p>

      {/* Filters */}
      <form className="flex gap-4 mb-6 flex-wrap">
        <div>
          <label className="block text-xs text-cream/50 mb-1">Fecha</label>
          <input
            type="date"
            name="date"
            defaultValue={date}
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
        <div className="flex items-end">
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
          <p className="text-xs text-cream/50">Platos en menú</p>
          <p className="text-3xl font-bold text-cream">{dailyMenus?.length ?? 0}</p>
        </div>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="bg-surface border border-cream/10 rounded-xl py-16 text-center text-cream/30">
          Sin pedidos para esta fecha{company_id ? ' y empresa' : ''}.
        </div>
      ) : (
        <div className="bg-surface border border-cream/10 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream/10">
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Plato</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Categoría</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Pedidos</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-cream/40 uppercase tracking-wide">Stock</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id} className={i !== rows.length - 1 ? 'border-b border-cream/10' : ''}>
                  <td className="px-5 py-4 text-cream font-medium">{row.dish?.name ?? '—'}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      row.dish?.category === 'MAIN'
                        ? 'bg-teal/20 text-teal'
                        : 'bg-terracota/20 text-terracota'
                    }`}>
                      {row.dish?.category === 'MAIN' ? 'Principal' : 'Postre'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right text-cream font-bold">{row.orders.length}</td>
                  <td className="px-5 py-4 text-right text-cream/50">
                    {row.stock_limit ?? '∞'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-cream/10 bg-carbon/30">
                <td colSpan={2} className="px-5 py-3 text-xs text-cream/50 font-medium uppercase">Total</td>
                <td className="px-5 py-3 text-right text-teal font-bold">{totalOrders}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
