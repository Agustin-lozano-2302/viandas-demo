import { createAdminClient } from '@/lib/supabase/admin'
import { DistributionClient } from '@/components/backoffice/distribution/DistributionClient'

interface SearchParams { date?: string; company_id?: string }

export default async function DistributionPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = createAdminClient()

  const today = new Date()
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const date = params.date ?? todayISO
  const companyFilter = params.company_id ?? ''

  const [{ data: orders }, { data: companies }] = await Promise.all([
    supabase
      .from('orders')
      .select(`
        id, packed_at, dish_name, dish_price, delivery_status,
        employee:employees(id, dni, full_name,
          company:companies(id, name)
        ),
        daily_menu:daily_menus(
          dish:dishes(id, name, category)
        )
      `)
      .eq('date', date)
      .order('created_at'),
    supabase.from('companies').select('id, name').eq('active', true).order('name'),
  ])

  type OrderRecord = {
    id: string; packed_at: string | null; dish_name: string | null; dish_price: number | null
    delivery_status: string | null
    employee: { id: string; dni: string; full_name: string; company: { id: string; name: string } | null } | null
    daily_menu: { dish: { id: string; name: string; category: string } | null } | null
  }
  const typedOrders = (orders ?? []) as unknown as OrderRecord[]
  const rows = typedOrders.map((o) => ({
    id: o.id,
    packed_at: o.packed_at,
    delivery_status: o.delivery_status as import('@/types').DeliveryStatus | null,
    employee: o.employee,
    dish: o.daily_menu?.dish ?? null,
    dish_name: o.dish_name as string | null,
    dish_price: o.dish_price as number | null,
  }))

  const filteredRows = companyFilter
    ? rows.filter((r) => r.employee?.company?.id === companyFilter)
    : rows

  const companyMap = new Map<string, { company_id: string; company_name: string; orders: typeof filteredRows }>()
  for (const row of filteredRows) {
    const cid = row.employee?.company?.id ?? 'unknown'
    const cname = row.employee?.company?.name ?? 'Sin empresa'
    if (!companyMap.has(cid)) companyMap.set(cid, { company_id: cid, company_name: cname, orders: [] })
    companyMap.get(cid)!.orders.push(row)
  }

  const groups = [...companyMap.values()].sort((a, b) => a.company_name.localeCompare(b.company_name))

  return (
    <div>
      {/* Filters */}
      <form className="mb-6 flex flex-wrap items-end gap-3">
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
            defaultValue={companyFilter}
            className="bg-surface border border-cream/20 rounded-lg px-3 py-2 text-sm text-cream focus:outline-none focus:ring-2 focus:ring-teal"
          >
            <option value="">Todas</option>
            {(companies ?? []).map((c: { id: string; name: string }) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-teal text-carbon text-sm font-semibold rounded-lg hover:bg-teal/80 transition-colors"
        >
          Ver
        </button>
      </form>

      <DistributionClient date={date} groups={groups} />
    </div>
  )
}
