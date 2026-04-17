import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MenuClient } from '@/components/app/MenuClient'
import type { DailyMenu, Dish, LogisticsConfig } from '@/types'

function toLocalISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getWeekRange(ref: Date): { from: string; to: string } {
  const day = ref.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const monday = new Date(ref)
  monday.setDate(ref.getDate() + diff)
  monday.setHours(0, 0, 0, 0)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { from: toLocalISO(monday), to: toLocalISO(sunday) }
}

interface SearchParams { date?: string }

export default async function MenuPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/app/login')

  const today = new Date()
  const todayISO = toLocalISO(today)
  const initialDate = params.date ?? todayISO

  const { from, to } = getWeekRange(today)

  const [
    { data: employeeRow },
    { data: logisticsConfig },
    { data: initialMenus },
    { data: weekOrders },
    { data: globalSettings },
  ] = await Promise.all([
    supabase
      .from('employees')
      .select('id, full_name, dni, company:companies(name)')
      .eq('id', user.id)
      .single(),
    supabase.from('logistics_config').select('*'),
    supabase
      .from('daily_menus')
      .select('*, dish:dishes(*)')
      .eq('date', initialDate)
      .order('created_at'),
    supabase
      .from('orders')
      .select('daily_menu_id, date')
      .eq('employee_id', user.id)
      .gte('date', from)
      .lte('date', to),
    supabase.from('global_settings').select('booking_window_days').single(),
  ])

  if (!employeeRow) redirect('/app/login')

  const menus = (initialMenus ?? []) as (DailyMenu & { dish: Dish })[]
  const weekOrderDates = [...new Set((weekOrders ?? []).map((o: { date: string }) => o.date))]
  const initialOrderedMenuIds = (weekOrders ?? [])
    .filter((o: { date: string }) => o.date === initialDate)
    .map((o: { daily_menu_id: string }) => o.daily_menu_id)

  const company = (Array.isArray(employeeRow.company) ? employeeRow.company[0] : employeeRow.company) as { name: string } | null

  return (
    <MenuClient
      employeeId={employeeRow.id}
      fullName={employeeRow.full_name}
      companyName={company?.name ?? ''}
      logisticsConfig={(logisticsConfig ?? []) as LogisticsConfig[]}
      bookingWindowDays={globalSettings?.booking_window_days ?? 2}
      initialDate={initialDate}
      initialMenus={menus}
      initialOrderedMenuIds={initialOrderedMenuIds}
      weekOrderDates={weekOrderDates}
    />
  )
}
