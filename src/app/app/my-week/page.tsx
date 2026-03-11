import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { LogisticsConfig } from '@/types'

function toLocalISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getWeekDays(ref: Date): Date[] {
  const day = ref.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const monday = new Date(ref)
  monday.setDate(ref.getDate() + diff)
  monday.setHours(0, 0, 0, 0)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

function isEditable(dateISO: string, logisticsConfig: LogisticsConfig[]): boolean {
  const todayISO = toLocalISO(new Date())
  if (dateISO < todayISO) return false
  if (dateISO > todayISO) return true
  const dayOfWeek = new Date().getDay()
  const config = logisticsConfig.find((c) => c.day_of_week === dayOfWeek)
  if (!config || !config.is_operational) return false
  const [h, m] = config.cutoff_time.split(':').map(Number)
  const cutoff = new Date()
  cutoff.setHours(h, m, 0, 0)
  return new Date() < cutoff
}

const DAY_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export default async function MyWeekPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/app/login')

  const today = new Date()
  const weekDays = getWeekDays(today)
  const from = toLocalISO(weekDays[0])
  const to = toLocalISO(weekDays[6])

  const [{ data: ordersRaw }, { data: logisticsConfig }, { data: employeeRow }] = await Promise.all([
    supabase
      .from('orders')
      .select(`
        id, date, status, packed_at, dish_name, dish_price,
        daily_menu:daily_menus(
          dish:dishes(id, name, category, price)
        )
      `)
      .eq('employee_id', user.id)
      .gte('date', from)
      .lte('date', to)
      .order('date'),
    supabase.from('logistics_config').select('*'),
    supabase.from('employees').select('full_name').eq('id', user.id).single(),
  ])

  type OrderRow = {
    id: string; date: string; status: string; packed_at: string | null
    dish_name: string | null; dish_price: number | null
    daily_menu: { dish: { id: string; name: string; category: string; price: number } | null } | null
  }
  const typedOrders = (ordersRaw ?? []) as unknown as OrderRow[]

  // Group orders by date
  const ordersByDate = new Map<string, OrderRow[]>()
  for (const o of typedOrders) {
    const arr = ordersByDate.get(o.date) ?? []
    arr.push(o)
    ordersByDate.set(o.date, arr)
  }

  const configs = (logisticsConfig ?? []) as LogisticsConfig[]
  const todayISO = toLocalISO(today)

  // Weekly total
  let weeklyTotal = 0
  for (const dayOrders of ordersByDate.values()) {
    for (const o of dayOrders) {
      weeklyTotal += Number(o.dish_price ?? o.daily_menu?.dish?.price ?? 0)
    }
  }

  return (
    <div className="min-h-screen bg-carbon flex flex-col pb-20">
      {/* Header */}
      <header className="bg-surface px-4 pt-14 pb-5 border-b border-cream/10">
        <div className="flex items-center gap-2 mb-3">
          <img src="/logo.svg" alt="Viandas Corp" className="w-8 h-8" />
          <span className="font-serif text-base font-bold text-cream">viandas <span className="text-teal">corp</span></span>
        </div>
        <p className="text-cream/50 text-sm">Mi semana</p>
        <h1 className="text-2xl font-bold text-cream">{employeeRow?.full_name?.split(' ')[0]}</h1>
      </header>

      {/* Weekly summary */}
      <div className="px-4 pt-5 pb-2">
        <div className="bg-surface border border-cream/10 rounded-2xl px-5 py-4 flex items-center justify-between">
          <p className="text-sm text-cream/50">Total semanal</p>
          <p className="text-2xl font-bold text-teal">${weeklyTotal.toFixed(2)}</p>
        </div>
      </div>

      {/* Days list */}
      <div className="flex flex-col gap-3 px-4 py-4">
        {weekDays.map((day) => {
          const iso = toLocalISO(day)
          const dow = day.getDay()
          const dayOrders = ordersByDate.get(iso) ?? []
          const config = configs.find((c) => c.day_of_week === dow)
          const operative = config?.is_operational ?? false
          const isToday = iso === todayISO
          const isPast = iso < todayISO
          const editable = isEditable(iso, configs)
          const dayTotal = dayOrders.reduce((s, o) => s + Number(o.dish_price ?? o.daily_menu?.dish?.price ?? 0), 0)

          return (
            <div
              key={iso}
              className={`bg-surface border rounded-2xl overflow-hidden transition-colors ${
                isToday ? 'border-teal/30' : 'border-cream/10'
              }`}
            >
              {/* Day header */}
              <div className={`flex items-center justify-between px-4 py-3 border-b border-cream/10 ${
                isPast ? 'opacity-70' : ''
              }`}>
                <div className="flex items-center gap-2">
                  {isToday && <span className="w-2 h-2 rounded-full bg-teal shrink-0" />}
                  <span className={`text-sm font-semibold ${isToday ? 'text-teal' : 'text-cream'}`}>
                    {DAY_LONG[dow]}
                  </span>
                  <span className="text-xs text-cream/40">
                    {day.getDate()} {MONTH_SHORT[day.getMonth()]}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {dayOrders.length > 0 && (
                    <span className="text-sm font-bold text-cream">${dayTotal.toFixed(2)}</span>
                  )}
                  {editable && (
                    <Link
                      href={`/app/menu?date=${iso}`}
                      className="text-xs text-teal border border-teal/40 px-3 py-1 rounded-lg hover:bg-teal/10 transition-colors"
                    >
                      {dayOrders.length > 0 ? 'Editar' : 'Pedir'}
                    </Link>
                  )}
                </div>
              </div>

              {/* Orders */}
              <div className="px-4 py-3">
                {dayOrders.length === 0 ? (
                  <div className="flex items-center gap-2 py-1">
                    {!operative ? (
                      <p className="text-xs text-cream/25">Día no operativo</p>
                    ) : isPast ? (
                      <p className="text-xs text-cream/25">Sin pedido</p>
                    ) : (
                      <p className="text-xs text-cream/40">Sin pedido aún</p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {dayOrders.map((order) => {
                      const dish = order.daily_menu?.dish
                      const name = order.dish_name ?? dish?.name ?? '—'
                      const price = order.dish_price ?? dish?.price ?? 0
                      const category = dish?.category
                      return (
                        <div key={order.id} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                                category === 'MAIN'
                                  ? 'bg-teal/15 text-teal'
                                  : 'bg-terracota/15 text-terracota'
                              }`}
                            >
                              {category === 'MAIN' ? 'Principal' : 'Postre'}
                            </span>
                            <span className="text-sm text-cream truncate">{name}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {order.packed_at && (
                              <span className="text-xs text-teal/70">Embolsado</span>
                            )}
                            <span className="text-sm text-cream/70">${Number(price).toFixed(2)}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
