import { createAdminClient } from '@/lib/supabase/admin'
import { ProductionClient } from '@/components/backoffice/production/ProductionClient'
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
      orders(id, employee:employees(id, full_name, company_id, company:companies(id, name)))
    `).gte('date', from).lte('date', to),
  ])

  const company_id = params.company_id

  type OrderWithEmployee = { id: string; employee: { id: string; full_name: string; company_id: string; company: { id: string; name: string } | null } | null }
  const dishMap = new Map<string, { dish: Dish; orderCount: number; companies: Set<string> }>()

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
        filtered.forEach((o) => {
          if (o.employee?.company?.name) existing.companies.add(o.employee.company.name)
        })
      } else {
        const companiesSet = new Set<string>()
        filtered.forEach((o) => {
          if (o.employee?.company?.name) companiesSet.add(o.employee.company.name)
        })
        dishMap.set(dish.id, { dish, orderCount: filtered.length, companies: companiesSet })
      }
    }
  }

  const rows = Array.from(dishMap.values())
    .filter((r) => r.orderCount > 0 || !company_id)
    .map((r) => ({ ...r, companies: [...r.companies] }))

  const totalOrders = rows.reduce((sum, r) => sum + r.orderCount, 0)
  const totalRevenue = rows.reduce((sum, r) => sum + r.orderCount * (r.dish.price ?? 0), 0)

  return (
    <ProductionClient
      from={from}
      to={to}
      company_id={company_id ?? ''}
      companies={(companies ?? []) as { id: string; name: string }[]}
      rows={rows}
      totalOrders={totalOrders}
      totalRevenue={totalRevenue}
    />
  )
}
