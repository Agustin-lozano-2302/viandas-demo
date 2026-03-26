'use client'

import { useState, useTransition, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { addDishToMenu, removeDishFromMenu, updateStockLimit } from '@/app/backoffice/(admin)/menu-planner/actions'
import type { Dish, DailyMenu } from '@/types'

function toLocalISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1)
  const last = new Date(year, month + 1, 0)
  const days: Date[] = []
  const startDow = (first.getDay() + 6) % 7 // Mon=0
  for (let i = startDow - 1; i >= 0; i--) days.push(new Date(year, month, -i))
  for (let d = 1; d <= last.getDate(); d++) days.push(new Date(year, month, d))
  while (days.length % 7 !== 0) {
    const nextDay = days[days.length - 1]
    days.push(new Date(nextDay.getFullYear(), nextDay.getMonth(), nextDay.getDate() + 1))
  }
  return days
}

const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const DAYS_ES = ['L','M','X','J','V','S','D']

interface Props {
  allDishes: Dish[]
  initialMenus: DailyMenu[]
  initialDate: string
}

export function MenuPlannerClient({ allDishes, initialMenus, initialDate }: Props) {
  const today = toLocalISO(new Date())
  const [selectedDate, setSelectedDate] = useState(initialDate)
  const [dailyMenus, setDailyMenus] = useState<DailyMenu[]>(initialMenus)
  const [monthMenuDates, setMonthMenuDates] = useState<Set<string>>(
    new Set(initialMenus.map((m) => m.date))
  )
  const [viewYear, setViewYear] = useState(() => parseInt(initialDate.split('-')[0]))
  const [viewMonth, setViewMonth] = useState(() => parseInt(initialDate.split('-')[1]) - 1)
  const [isPending, startTransition] = useTransition()
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchMenusForDate = useCallback(async (date: string) => {
    const { data } = await supabase
      .from('daily_menus')
      .select('*, dish:dishes(*)')
      .eq('date', date)
    setDailyMenus(data ?? [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchMonthDates = useCallback(async (year: number, month: number) => {
    const from = `${year}-${String(month + 1).padStart(2, '0')}-01`
    const to = `${year}-${String(month + 1).padStart(2, '0')}-31`
    const { data } = await supabase
      .from('daily_menus')
      .select('date')
      .gte('date', from)
      .lte('date', to)
    setMonthMenuDates(new Set((data ?? []).map((r: { date: string }) => r.date)))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSelectDate(date: string) {
    setSelectedDate(date)
    await fetchMenusForDate(date)
  }

  async function handleMonthNav(dir: -1 | 1) {
    const d = new Date(viewYear, viewMonth + dir, 1)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
    await fetchMonthDates(d.getFullYear(), d.getMonth())
  }

  const assignedDishIds = new Set(dailyMenus.map((m) => m.dish_id))

  function handleAdd(dish_id: string) {
    startTransition(async () => {
      const result = await addDishToMenu(selectedDate, dish_id)
      if (result?.error) { setError(result.error); return }
      setError(null)
      await fetchMenusForDate(selectedDate)
      setMonthMenuDates((prev) => new Set([...prev, selectedDate]))
    })
  }

  function handleRemove(id: string) {
    startTransition(async () => {
      const result = await removeDishFromMenu(id)
      if (result?.error) { setError(result.error); return }
      setError(null)
      await fetchMenusForDate(selectedDate)
    })
  }

  function handleStockSave(id: string) {
    const val = stockEdits[id]
    const parsed = val === '' ? null : parseInt(val)
    startTransition(async () => {
      const result = await updateStockLimit(id, parsed)
      if (result?.error) { setError(result.error); return }
      setError(null)
      setStockEdits((e) => { const n = { ...e }; delete n[id]; return n })
    })
  }

  const days = getMonthGrid(viewYear, viewMonth)

  return (
    <div className="flex gap-0 h-full">
      {/* LEFT PANEL */}
      <div className="w-80 shrink-0 border-r border-cream/10 flex flex-col">
        {/* Mini Calendar */}
        <div className="p-4 border-b border-cream/10">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => handleMonthNav(-1)}
              className="p-1 text-cream/50 hover:text-cream transition-colors"
            >
              ‹
            </button>
            <span className="text-sm font-medium text-cream">
              {MONTHS_ES[viewMonth]} {viewYear}
            </span>
            <button
              onClick={() => handleMonthNav(1)}
              className="p-1 text-cream/50 hover:text-cream transition-colors"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center">
            {DAYS_ES.map((d) => (
              <div key={d} className="text-xs text-cream/30 py-1">{d}</div>
            ))}
            {days.map((day, i) => {
              const iso = toLocalISO(day)
              const isCurrentMonth = day.getMonth() === viewMonth
              const isSelected = iso === selectedDate
              const isToday = iso === today
              const hasMenu = monthMenuDates.has(iso)

              return (
                <button
                  key={i}
                  onClick={() => handleSelectDate(iso)}
                  className={`relative text-xs py-1 rounded-md transition-colors ${
                    !isCurrentMonth ? 'text-cream/15' :
                    isSelected ? 'bg-teal text-carbon font-bold' :
                    isToday ? 'bg-cream/10 text-cream font-semibold' :
                    'text-cream/70 hover:bg-cream/10'
                  }`}
                >
                  {day.getDate()}
                  {hasMenu && isCurrentMonth && !isSelected && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-teal" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Assigned dishes for selected date */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            {error && (
              <p className="text-sm text-terracota bg-terracota/10 border border-terracota/30 px-3 py-2 rounded-lg mb-3">
                {error}
              </p>
            )}
            <p className="text-xs font-medium text-cream/50 mb-3">
              Menú {selectedDate}
            </p>

            {dailyMenus.length === 0 ? (
              <p className="text-xs text-cream/30 text-center py-8">
                Sin platos asignados. Agregá desde el catálogo →
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {dailyMenus.map((menu) => {
                  const dish = menu.dish
                  if (!dish) return null
                  const isEditingStock = menu.id in stockEdits
                  return (
                    <div
                      key={menu.id}
                      className="bg-carbon rounded-xl p-3 border border-cream/10 flex items-start gap-3"
                    >
                      {dish.photo_url ? (
                        <img src={dish.photo_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-surface shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-cream font-medium truncate">{dish.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-cream/40">Stock:</span>
                          {isEditingStock ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                value={stockEdits[menu.id]}
                                onChange={(e) => setStockEdits((s) => ({ ...s, [menu.id]: e.target.value }))}
                                className="w-16 bg-surface border border-cream/20 rounded px-2 py-0.5 text-xs text-cream focus:outline-none focus:ring-1 focus:ring-teal"
                              />
                              <button
                                onClick={() => handleStockSave(menu.id)}
                                className="text-xs text-teal hover:text-teal/70"
                                disabled={isPending}
                              >
                                ✓
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() =>
                                setStockEdits((s) => ({
                                  ...s,
                                  [menu.id]: menu.stock_limit?.toString() ?? '',
                                }))
                              }
                              className="text-xs text-cream/60 hover:text-teal transition-colors"
                            >
                              {menu.stock_limit ?? 'ilimitado'}
                            </button>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemove(menu.id)}
                        disabled={isPending}
                        className="text-cream/30 hover:text-terracota transition-colors shrink-0"
                      >
                        <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — Catalog */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-cream/10">
          <p className="text-sm font-medium text-cream">Catálogo de platos</p>
          <p className="text-xs text-cream/40">Hacé click en un plato para agregarlo al menú del día</p>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {allDishes.filter((d) => !d.deleted_at).map((dish) => {
              const assigned = assignedDishIds.has(dish.id)
              return (
                <div
                  key={dish.id}
                  className={`bg-surface rounded-xl border p-3 flex gap-3 items-start transition-colors ${
                    assigned ? 'border-teal/40 opacity-60' : 'border-cream/10 hover:border-cream/20'
                  }`}
                >
                  {dish.photo_url ? (
                    <img src={dish.photo_url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-carbon shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-teal">{dish.category === 'MAIN' ? 'Principal' : 'Postre'}</p>
                    <p className="text-sm text-cream font-medium truncate">{dish.name}</p>
                    <p className="text-xs text-cream/50">${Number(dish.price).toFixed(2)}</p>
                  </div>
                  <button
                    onClick={() => !assigned && handleAdd(dish.id)}
                    disabled={assigned || isPending}
                    className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      assigned
                        ? 'bg-teal/20 text-teal cursor-default'
                        : 'bg-teal text-carbon hover:bg-teal/80'
                    }`}
                  >
                    {assigned ? '✓' : '+'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
