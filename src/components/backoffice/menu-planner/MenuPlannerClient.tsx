'use client'

import { useState, useTransition, useCallback, useRef, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { removeDishFromMenu, assignDishToDates } from '@/app/backoffice/(admin)/menu-planner/actions'
import type { Dish, DailyMenu } from '@/types'

function toLocalISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getMonthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1)
  const last = new Date(year, month + 1, 0)
  const days: Date[] = []
  const startDow = (first.getDay() + 6) % 7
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
const CATEGORY_LABEL: Record<string, string> = {
  MAIN: 'Principal',
  DESSERT: 'Postre',
  BEVERAGE: 'Bebida',
  SNACK: 'Snack',
}
const ALL_CATEGORIES = ['MAIN', 'DESSERT', 'BEVERAGE', 'SNACK']

interface Props {
  allDishes: Dish[]
  initialMenus: DailyMenu[]
  initialDate: string
}

// ─── Assign Dates Modal ────────────────────────────────────────────────────────

interface ModalProps {
  dish: Dish
  initialYear: number
  initialMonth: number
  onClose: () => void
  onSuccess: (addCount: number) => void
}

function AssignDatesModal({ dish, initialYear, initialMonth, onClose, onSuccess }: ModalProps) {
  const supabase = createClient()
  const [viewYear, setViewYear] = useState(initialYear)
  const [viewMonth, setViewMonth] = useState(initialMonth)
  const [existingDates, setExistingDates] = useState<Set<string>>(new Set())
  const [toAdd, setToAdd] = useState<Set<string>>(new Set())
  const [toRemove, setToRemove] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    async function load() {
      setIsLoading(true)
      const { data } = await supabase
        .from('daily_menus')
        .select('date')
        .eq('dish_id', dish.id)
      setExistingDates(new Set((data ?? []).map((r: { date: string }) => r.date)))
      setIsLoading(false)
    }
    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dish.id])

  const days = getMonthGrid(viewYear, viewMonth)

  function toggleDay(day: Date) {
    if (day.getMonth() !== viewMonth) return
    const iso = toLocalISO(day)
    const isExisting = existingDates.has(iso)
    if (isExisting) {
      setToRemove(prev => {
        const next = new Set(prev)
        if (next.has(iso)) next.delete(iso)
        else next.add(iso)
        return next
      })
    } else {
      setToAdd(prev => {
        const next = new Set(prev)
        if (next.has(iso)) next.delete(iso)
        else next.add(iso)
        return next
      })
    }
  }

  function selectWeekdays() {
    setToAdd(prev => {
      const next = new Set(prev)
      days.forEach(day => {
        if (day.getMonth() !== viewMonth) return
        const dow = (day.getDay() + 6) % 7
        if (dow <= 4) {
          const iso = toLocalISO(day)
          if (!existingDates.has(iso)) next.add(iso)
        }
      })
      return next
    })
  }

  function selectWeekends() {
    setToAdd(prev => {
      const next = new Set(prev)
      days.forEach(day => {
        if (day.getMonth() !== viewMonth) return
        const dow = (day.getDay() + 6) % 7
        if (dow >= 5) {
          const iso = toLocalISO(day)
          if (!existingDates.has(iso)) next.add(iso)
        }
      })
      return next
    })
  }

  function selectWholeMonth() {
    setToAdd(prev => {
      const next = new Set(prev)
      days.forEach(day => {
        if (day.getMonth() !== viewMonth) return
        const iso = toLocalISO(day)
        if (!existingDates.has(iso)) next.add(iso)
      })
      return next
    })
  }

  function selectNextWeek() {
    const todayDate = new Date()
    const dow = (todayDate.getDay() + 6) % 7
    const nextMon = new Date(todayDate)
    nextMon.setDate(todayDate.getDate() + (7 - dow))
    setToAdd(prev => {
      const next = new Set(prev)
      for (let i = 0; i < 5; i++) {
        const d = new Date(nextMon)
        d.setDate(nextMon.getDate() + i)
        const iso = toLocalISO(d)
        if (!existingDates.has(iso)) next.add(iso)
      }
      return next
    })
  }

  function clearSelections() {
    setToAdd(new Set())
    setToRemove(new Set())
  }

  function handleConfirm() {
    const datesToAdd = [...toAdd]
    const datesToRemove = [...toRemove]
    if (datesToAdd.length === 0 && datesToRemove.length === 0) return
    startTransition(async () => {
      const result = await assignDishToDates(dish.id, datesToAdd, datesToRemove)
      if (result?.error) { setConfirmError(result.error); return }
      onSuccess(datesToAdd.length)
    })
  }

  const addCount = toAdd.size
  const removeCount = toRemove.size
  const hasChanges = addCount > 0 || removeCount > 0

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
      onClick={e => { if (e.target === e.currentTarget && !isPending) onClose() }}
    >
      <div className="bg-surface border border-cream/10 rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-auto flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-cream/10 shrink-0">
          <div className="flex items-center gap-3">
            {dish.photo_url ? (
              <img src={dish.photo_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-carbon shrink-0" />
            )}
            <div>
              <p className="text-sm font-semibold text-cream">{dish.name}</p>
              <p className="text-xs text-teal">{CATEGORY_LABEL[dish.category] ?? dish.category}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isPending}
            className="text-cream/40 hover:text-cream transition-colors text-2xl leading-none"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex-1 overflow-y-auto">
          {/* Shortcuts */}
          <div className="flex flex-wrap gap-2 mb-5">
            {[
              { label: 'Lun–Vie', fn: selectWeekdays },
              { label: 'Fin de semana', fn: selectWeekends },
              { label: 'Todo el mes', fn: selectWholeMonth },
              { label: 'Próxima semana', fn: selectNextWeek },
            ].map(({ label, fn }) => (
              <button
                key={label}
                onClick={fn}
                className="text-xs px-3 py-1.5 rounded-full border border-cream/20 text-cream/60 hover:border-cream/50 hover:text-cream transition-colors"
              >
                {label}
              </button>
            ))}
            <button
              onClick={clearSelections}
              className="text-xs px-3 py-1.5 rounded-full border border-terracota/30 text-terracota/60 hover:border-terracota hover:text-terracota transition-colors"
            >
              Limpiar
            </button>
          </div>

          {/* Month nav */}
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => { const d = new Date(viewYear, viewMonth - 1, 1); setViewYear(d.getFullYear()); setViewMonth(d.getMonth()) }}
              className="p-1.5 rounded-lg text-cream/50 hover:text-cream hover:bg-cream/10 transition-colors text-lg"
            >
              ‹
            </button>
            <span className="text-sm font-medium text-cream">{MONTHS_ES[viewMonth]} {viewYear}</span>
            <button
              onClick={() => { const d = new Date(viewYear, viewMonth + 1, 1); setViewYear(d.getFullYear()); setViewMonth(d.getMonth()) }}
              className="p-1.5 rounded-lg text-cream/50 hover:text-cream hover:bg-cream/10 transition-colors text-lg"
            >
              ›
            </button>
          </div>

          {/* Calendar */}
          {isLoading ? (
            <div className="flex items-center justify-center h-40 text-cream/40 text-sm">Cargando...</div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {DAYS_ES.map(d => (
                  <div key={d} className="text-xs text-cream/30 py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((day, i) => {
                  const isCurrentMonth = day.getMonth() === viewMonth
                  const iso = toLocalISO(day)
                  const isExisting = existingDates.has(iso)
                  const isToAdd = toAdd.has(iso)
                  const isToRemove = toRemove.has(iso)

                  let cls = 'aspect-square flex items-center justify-center rounded-lg text-xs relative transition-all select-none '
                  if (!isCurrentMonth) {
                    cls += 'text-cream/15 cursor-default'
                  } else if (isToRemove) {
                    cls += 'border-2 border-dashed border-terracota text-terracota font-semibold cursor-pointer'
                  } else if (isToAdd) {
                    cls += 'bg-teal text-carbon font-bold cursor-pointer'
                  } else if (isExisting) {
                    cls += 'bg-teal/15 text-teal font-semibold border border-teal/40 cursor-pointer'
                  } else {
                    cls += 'text-cream/70 hover:bg-cream/10 border border-transparent hover:border-cream/20 cursor-pointer'
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => toggleDay(day)}
                      disabled={!isCurrentMonth}
                      className={cls}
                    >
                      {day.getDate()}
                      {isExisting && !isToRemove && (
                        <span className="absolute top-0.5 right-0.5 text-teal text-[8px] font-bold leading-none">✓</span>
                      )}
                      {isToRemove && (
                        <span className="absolute top-0.5 right-0.5 text-terracota text-[9px] font-bold leading-none">−</span>
                      )}
                      {isToAdd && (
                        <span className="absolute top-0.5 right-0.5 text-carbon text-[9px] font-bold leading-none">+</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {/* Legend */}
          <div className="flex gap-4 mt-4 text-xs text-cream/40 flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-teal/15 border border-teal/40 inline-block shrink-0" />
              Ya asignado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-teal inline-block shrink-0" />
              Agregar
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border-2 border-dashed border-terracota inline-block shrink-0" />
              Quitar
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t border-cream/10 shrink-0">
          <div className="text-xs">
            {confirmError ? (
              <span className="text-terracota">{confirmError}</span>
            ) : !hasChanges ? (
              <span className="text-cream/40">Seleccioná al menos un día</span>
            ) : (
              <span className="text-cream/60">
                {addCount > 0 && <span className="text-teal">{addCount} {addCount === 1 ? 'día' : 'días'} a agregar</span>}
                {addCount > 0 && removeCount > 0 && <span className="text-cream/30"> · </span>}
                {removeCount > 0 && <span className="text-terracota">{removeCount} {removeCount === 1 ? 'día' : 'días'} a quitar</span>}
              </span>
            )}
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={onClose}
              disabled={isPending}
              className="text-sm px-4 py-2 rounded-lg border border-cream/20 text-cream/60 hover:text-cream hover:border-cream/40 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={!hasChanges || isPending}
              className="text-sm px-4 py-2 rounded-lg bg-teal text-carbon font-semibold disabled:opacity-40 hover:bg-teal/80 transition-colors"
            >
              {isPending ? 'Guardando…' : 'Asignar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────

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
  const [error, setError] = useState<string | null>(null)

  // Search + filter
  const [searchTerm, setSearchTerm] = useState('')
  const [searchExpanded, setSearchExpanded] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [activeCategories, setActiveCategories] = useState<Set<string>>(new Set(ALL_CATEGORIES))
  const filterRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)

  // Modal + toast
  const [assignDish, setAssignDish] = useState<Dish | null>(null)
  const [toast, setToast] = useState<string | null>(null)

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

  function handleRemove(id: string) {
    startTransition(async () => {
      const result = await removeDishFromMenu(id)
      if (result?.error) { setError(result.error); return }
      setError(null)
      await fetchMenusForDate(selectedDate)
    })
  }

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  async function handleAssignSuccess(addCount: number) {
    setAssignDish(null)
    await fetchMenusForDate(selectedDate)
    await fetchMonthDates(viewYear, viewMonth)
    if (addCount > 0) showToast(`Asignado a ${addCount} ${addCount === 1 ? 'día' : 'días'}`)
  }

  // Close filter/search on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setFilterOpen(false)
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchExpanded(false)
        setSearchTerm('')
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  function toggleCategory(cat: string) {
    setActiveCategories(prev => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  const filteredDishes = allDishes
    .filter(d => !d.deleted_at)
    .filter(d => activeCategories.has(d.category))
    .filter(d => !searchTerm || d.name.toLowerCase().includes(searchTerm.toLowerCase()))

  const days = getMonthGrid(viewYear, viewMonth)

  return (
    <>
      <div className="flex gap-0 h-full">
        {/* LEFT PANEL */}
        <div className="w-80 shrink-0 border-r border-cream/10 flex flex-col">
          {/* Mini Calendar */}
          <div className="p-4 border-b border-cream/10">
            <div className="flex items-center justify-between mb-3">
              <button onClick={() => handleMonthNav(-1)} className="p-1 text-cream/50 hover:text-cream transition-colors">‹</button>
              <span className="text-sm font-medium text-cream">{MONTHS_ES[viewMonth]} {viewYear}</span>
              <button onClick={() => handleMonthNav(1)} className="p-1 text-cream/50 hover:text-cream transition-colors">›</button>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {DAYS_ES.map(d => (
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
              <p className="text-xs font-medium text-cream/50 mb-3">Menú {selectedDate}</p>
              {dailyMenus.length === 0 ? (
                <p className="text-xs text-cream/30 text-center py-8">
                  Sin platos asignados. Usá "Asignar fechas" →
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {dailyMenus.map(menu => {
                    const dish = menu.dish
                    if (!dish) return null
                    return (
                      <div key={menu.id} className="bg-carbon rounded-xl p-3 border border-cream/10 flex items-start gap-3">
                        {dish.photo_url ? (
                          <img src={dish.photo_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-surface shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-cream font-medium truncate">{dish.name}</p>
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
          <div className="p-4 border-b border-cream/10 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-cream">Catálogo de platos</p>
              <p className="text-xs text-cream/40">Elegí un plato y asignalo a varios días de un saque</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {/* Expandable search */}
              <div
                ref={searchRef}
                onClick={() => !searchExpanded && setSearchExpanded(true)}
                className={`flex items-center gap-2 border border-cream/20 rounded-full h-8 transition-all overflow-hidden ${
                  searchExpanded ? 'px-3 w-48 cursor-text' : 'px-0 w-8 justify-center cursor-pointer hover:border-cream/40'
                }`}
              >
                <svg className="w-3.5 h-3.5 text-cream/50 shrink-0 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
                </svg>
                {searchExpanded && (
                  <input
                    autoFocus
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Buscar plato…"
                    className="bg-transparent text-xs text-cream placeholder:text-cream/30 outline-none w-full"
                  />
                )}
              </div>

              {/* Category filter */}
              <div ref={filterRef} className="relative">
                <button
                  onClick={() => setFilterOpen(o => !o)}
                  className={`flex items-center gap-1.5 text-xs h-8 px-3 rounded-full border transition-colors ${
                    filterOpen
                      ? 'bg-teal text-carbon border-teal'
                      : 'border-cream/20 text-cream/60 hover:border-cream/40 hover:text-cream'
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path d="M3 6h18M6 12h12M10 18h4" />
                  </svg>
                  Categoría
                  {activeCategories.size < ALL_CATEGORIES.length && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${filterOpen ? 'bg-carbon text-cream' : 'bg-teal text-carbon'}`}>
                      {activeCategories.size}
                    </span>
                  )}
                </button>
                {filterOpen && (
                  <div className="absolute right-0 top-10 bg-surface border border-cream/20 rounded-xl p-3 min-w-40 shadow-xl z-10">
                    <p className="text-xs font-medium text-cream/50 mb-2">Categoría</p>
                    {ALL_CATEGORIES.map(cat => (
                      <label key={cat} className="flex items-center gap-2 py-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeCategories.has(cat)}
                          onChange={() => toggleCategory(cat)}
                          className="accent-teal"
                        />
                        <span className="text-xs text-cream/80">{CATEGORY_LABEL[cat]}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {filteredDishes.length === 0 ? (
              <p className="text-xs text-cream/30 text-center py-12">No se encontraron platos</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredDishes.map(dish => {
                  const assignedToday = dailyMenus.some(m => m.dish_id === dish.id)
                  return (
                    <div
                      key={dish.id}
                      onClick={() => setAssignDish(dish)}
                      className={`group relative bg-surface rounded-xl border p-3 flex gap-3 items-start cursor-pointer overflow-hidden transition-colors ${
                        assignedToday ? 'border-teal/40' : 'border-cream/10 hover:border-cream/30'
                      }`}
                    >
                      {dish.photo_url ? (
                        <img src={dish.photo_url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-carbon shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-teal">{CATEGORY_LABEL[dish.category] ?? dish.category}</p>
                        <p className="text-sm text-cream font-medium truncate">{dish.name}</p>
                        <p className="text-xs text-cream/50">${Number(dish.price).toFixed(2)}</p>
                      </div>
                      {assignedToday && (
                        <span className="shrink-0 w-5 h-5 rounded-full bg-teal/20 text-teal flex items-center justify-center text-[10px] font-bold">✓</span>
                      )}
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-carbon/70 backdrop-blur-[2px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-xl">
                        <span className="bg-teal text-carbon text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2">
                          📅 Asignar fechas
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assign Dates Modal */}
      {assignDish && (
        <AssignDatesModal
          dish={assignDish}
          initialYear={viewYear}
          initialMonth={viewMonth}
          onClose={() => setAssignDish(null)}
          onSuccess={handleAssignSuccess}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-carbon border border-cream/10 text-cream text-sm px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 z-50 pointer-events-none">
          <span className="w-5 h-5 rounded-full bg-teal text-carbon flex items-center justify-center text-xs font-bold shrink-0">✓</span>
          {toast}
        </div>
      )}
    </>
  )
}
