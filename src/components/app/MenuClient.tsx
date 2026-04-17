'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { confirmOrder, cancelOrder } from '@/app/app/menu/actions'
import { DetailBottomSheet } from './DetailBottomSheet'
import { SkeletonSection } from './SkeletonCard'
import type { Dish, DailyMenu, LogisticsConfig } from '@/types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toLocalISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getWeekDays(ref: Date): Date[] {
  const day = ref.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const monday = new Date(ref)
  monday.setDate(ref.getDate() + diff)
  monday.setHours(0, 0, 0, 0)
  return Array.from({ length: 10 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

function isEditable(dateISO: string, logisticsConfig: LogisticsConfig[]): boolean {
  const today = new Date()
  const todayISO = toLocalISO(today)
  const maxDate = new Date(today)
  maxDate.setDate(today.getDate() + 2)
  const maxDateISO = toLocalISO(maxDate)

  if (dateISO < todayISO || dateISO > maxDateISO) return false

  // Today — check cutoff
  if (dateISO === todayISO) {
    const dayOfWeek = today.getDay()
    const config = logisticsConfig.find((c) => c.day_of_week === dayOfWeek)
    if (!config || !config.is_operational) return false
    const [h, m] = config.cutoff_time.split(':').map(Number)
    const cutoff = new Date()
    cutoff.setHours(h, m, 0, 0)
    return new Date() < cutoff
  }

  const dayOfWeek = new Date(dateISO + 'T00:00:00').getDay()
  const config = logisticsConfig.find((c) => c.day_of_week === dayOfWeek)
  return config?.is_operational ?? false
}

const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

// ─── Types ───────────────────────────────────────────────────────────────────

interface Props {
  employeeId: string
  fullName: string
  companyName: string
  logisticsConfig: LogisticsConfig[]
  initialDate: string
  initialMenus: (DailyMenu & { dish: Dish })[]
  initialOrderedMenuIds: string[]
  weekOrderDates: string[]
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function WeekSelector({
  days,
  selectedDate,
  orderedDates,
  logisticsConfig,
  onSelect,
}: {
  days: Date[]
  selectedDate: string
  orderedDates: string[]
  logisticsConfig: LogisticsConfig[]
  onSelect: (iso: string) => void
}) {
  const today = new Date()
  const todayISO = toLocalISO(today)
  const maxDate = new Date(today)
  maxDate.setDate(today.getDate() + 2)
  const maxDateISO = toLocalISO(maxDate)
  const futureDays = days.filter((d) => {
    const iso = toLocalISO(d)
    if (iso < todayISO || iso > maxDateISO) return false
    const dow = d.getDay()
    const config = logisticsConfig.find((c) => c.day_of_week === dow)
    return config?.is_operational ?? false
  })

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 px-4 scrollbar-none">
      {futureDays.map((day) => {
        const iso = toLocalISO(day)
        const isSelected = iso === selectedDate
        const dow = day.getDay()
        const config = logisticsConfig.find((c) => c.day_of_week === dow)
        const operative = config?.is_operational ?? false
        const hasOrder = orderedDates.includes(iso)

        return (
          <button
            key={iso}
            onClick={() => onSelect(iso)}
            className={`flex flex-col items-center gap-1 px-3 py-2.5 rounded-2xl shrink-0 min-w-14 transition-colors ${
              isSelected
                ? 'bg-teal text-carbon'
                : !operative
                ? 'text-cream/20'
                : 'text-cream/70 hover:bg-surface'
            }`}
          >
            <span className="text-xs font-medium">{DAY_SHORT[dow]}</span>
            <span className={`text-lg font-bold leading-none ${isSelected ? 'text-carbon' : ''}`}>
              {day.getDate()}
            </span>
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                hasOrder
                  ? isSelected
                    ? 'bg-carbon/50'
                    : 'bg-teal'
                  : 'bg-transparent'
              }`}
            />
          </button>
        )
      })}
    </div>
  )
}

function DishCard({
  menu,
  isOrdered,
  onClick,
  disabled,
}: {
  menu: DailyMenu & { dish: Dish }
  isOrdered: boolean
  onClick: () => void
  disabled: boolean
}) {
  const dish = menu.dish

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col ${
        isOrdered
          ? 'border-teal shadow-lg shadow-teal/20'
          : 'border-cream/10 hover:border-cream/25'
      } ${disabled ? 'opacity-60 cursor-default' : ''}`}
    >
      {/* Ordered badge */}
      {isOrdered && (
        <div className="absolute top-2.5 right-2.5 z-10 w-6 h-6 bg-teal rounded-full flex items-center justify-center shadow">
          <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-carbon">
            <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" />
          </svg>
        </div>
      )}

      {/* Photo */}
      <div className="aspect-4/3 bg-carbon overflow-hidden">
        {dish.photo_url && <img src={dish.photo_url} alt={dish.name} className="w-full h-full object-cover" />}
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col gap-2 bg-surface flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-cream leading-tight">{dish.name}</h3>
          <img src="/logo.svg" alt="Viandas Corp" className="w-7 h-7 shrink-0" />
        </div>

        {dish.allergen_tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {dish.allergen_tags.slice(0, 2).map((t) => (
              <span key={t} className="text-xs px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota">
                {t}
              </span>
            ))}
            {dish.allergen_tags.length > 2 && (
              <span className="text-xs text-cream/30">+{dish.allergen_tags.length - 2}</span>
            )}
          </div>
        )}

        <p className="text-xs text-teal/70 mt-auto pt-1">Ver detalle →</p>
      </div>
    </div>
  )
}

function DishCardDesktop({
  menu,
  isOrdered,
  onClick,
  disabled,
}: {
  menu: DailyMenu & { dish: Dish }
  isOrdered: boolean
  onClick: () => void
  disabled: boolean
}) {
  const dish = menu.dish

  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex gap-0 ${
        isOrdered
          ? 'border-teal shadow-lg shadow-teal/20'
          : 'border-cream/10 hover:border-cream/25'
      } ${disabled ? 'opacity-60 cursor-default' : ''}`}
    >
      {/* Photo */}
      <div className="w-28 h-24 shrink-0 bg-carbon overflow-hidden">
        {dish.photo_url && <img src={dish.photo_url} alt={dish.name} className="w-full h-full object-cover" />}
      </div>

      {/* Info */}
      <div className="flex-1 p-3 bg-surface flex flex-col gap-1.5">
        <h3 className="text-sm font-semibold text-cream leading-tight">{dish.name}</h3>
        {dish.allergen_tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {dish.allergen_tags.slice(0, 3).map((t) => (
              <span key={t} className="text-xs px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota">
                {t}
              </span>
            ))}
          </div>
        )}
        <p className="text-xs text-teal/70 mt-auto">Ver detalle →</p>
      </div>

      {/* Nutritional sidebar */}
      <div className="shrink-0 w-20 bg-carbon/40 border-l border-cream/10 flex flex-col items-center justify-center gap-1 px-2 py-3">
        {isOrdered ? (
          <>
            <div className="w-7 h-7 bg-teal rounded-full flex items-center justify-center">
              <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-carbon">
                <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" />
              </svg>
            </div>
            <span className="text-[9px] text-teal font-medium">Pedido</span>
          </>
        ) : (
          <>
            <span className="text-xs font-bold text-teal">{dish.kcal}</span>
            <span className="text-[9px] text-cream/40 uppercase tracking-wide">kcal</span>
            {dish.protein_g && <span className="text-[9px] text-cream/40">P {dish.protein_g}g</span>}
            {dish.carbs_g && <span className="text-[9px] text-cream/40">H {dish.carbs_g}g</span>}
            {dish.fat_g && <span className="text-[9px] text-cream/40">G {dish.fat_g}g</span>}
          </>
        )}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function MenuClient({
  employeeId,
  fullName,
  companyName,
  logisticsConfig,
  initialDate,
  initialMenus,
  initialOrderedMenuIds,
  weekOrderDates: initialWeekOrderDates,
}: Props) {
  const weekDays = getWeekDays(new Date())
  const [selectedDate, setSelectedDate] = useState(initialDate)
  const [menus, setMenus] = useState(initialMenus)
  const [orderedMenuIds, setOrderedMenuIds] = useState(initialOrderedMenuIds)
  const [weekOrderDates, setWeekOrderDates] = useState(initialWeekOrderDates)
  const [loading, setLoading] = useState(false)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [detailMenu, setDetailMenu] = useState<(DailyMenu & { dish: Dish }) | null>(null)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [confirmedDish, setConfirmedDish] = useState<{ dish: Dish; date: string } | null>(null)
  const [showChangeConfirm, setShowChangeConfirm] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')
  const [menuCatFilter, setMenuCatFilter] = useState('ALL')

  const supabase = createClient()
  const canEdit = isEditable(selectedDate, logisticsConfig)

  const handleDayChange = useCallback(async (date: string) => {
    if (date === selectedDate) return
    setSelectedDate(date)
    setMenuSearch('')
    setMenuCatFilter('ALL')
    setLoading(true)

    const [{ data: newMenus }, { data: newOrders }] = await Promise.all([
      supabase.from('daily_menus').select('*, dish:dishes(*)').eq('date', date),
      supabase.from('orders').select('daily_menu_id').eq('employee_id', employeeId).eq('date', date),
    ])

    const menus = (newMenus ?? []) as (DailyMenu & { dish: Dish })[]
    const orderedIds = (newOrders ?? []).map((o: { daily_menu_id: string }) => o.daily_menu_id)

    setMenus(menus)
    setOrderedMenuIds(orderedIds)
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, employeeId])

  const [orderError, setOrderError] = useState<string | null>(null)

  // Detect if confirming would replace an existing order in the same category
  const isChangingOrder = detailMenu
    ? !orderedMenuIds.includes(detailMenu.id) &&
      menus.some((m) => orderedMenuIds.includes(m.id) && m.dish.category === detailMenu.dish.category)
    : false

  function handleConfirmOrAsk() {
    if (isChangingOrder) {
      setShowChangeConfirm(true)
    } else {
      handleConfirm()
    }
  }

  async function handleCancel() {
    if (!detailMenu) return
    const menuId = detailMenu.id
    setCancellingId(menuId)
    setOrderError(null)
    try {
      const result = await cancelOrder(selectedDate, menuId)
      if (result?.error) {
        setOrderError(result.error)
        return
      }
      const remaining = orderedMenuIds.filter((id) => id !== menuId)
      setOrderedMenuIds(remaining)
      if (remaining.length === 0) {
        setWeekOrderDates((prev) => prev.filter((d) => d !== selectedDate))
      }
      setDetailMenu(null)
    } finally {
      setCancellingId(null)
    }
  }

  async function handleConfirm() {
    if (!detailMenu) return
    const menuId = detailMenu.id
    const newCategory = detailMenu.dish.category
    setConfirmingId(menuId)
    setOrderError(null)
    try {
      // Keep existing orders from other categories, replace only the same category
      const otherCategoryOrderIds = orderedMenuIds.filter((id) => {
        const m = menus.find((menu) => menu.id === id)
        return m && m.dish.category !== newCategory
      })
      const allMenuIds = [...otherCategoryOrderIds, menuId]

      const result = await confirmOrder(selectedDate, allMenuIds)
      if (result?.error) {
        setOrderError(result.error)
        return
      }
      setOrderedMenuIds(allMenuIds)
      setWeekOrderDates((prev) => [...new Set([...prev, selectedDate])])
      setConfirmedDish({ dish: detailMenu.dish, date: selectedDate })
      setDetailMenu(null)
      setShowSuccessModal(true)
    } finally {
      setConfirmingId(null)
    }
  }

  const filteredMenus = menus.filter((m) => {
    const matchSearch = m.dish.name.toLowerCase().includes(menuSearch.toLowerCase())
    const matchCat = menuCatFilter === 'ALL' || m.dish.category === menuCatFilter
    return matchSearch && matchCat
  })
  const mainMenus = filteredMenus.filter((m) => m.dish.category === 'MAIN')
  const dessertMenus = filteredMenus.filter((m) => m.dish.category === 'DESSERT')

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Buen día'
    if (h < 20) return 'Buenas tardes'
    return 'Buenas noches'
  })()

  const selectedDayDate = weekDays.find((d) => toLocalISO(d) === selectedDate)
  const dayLabel = selectedDayDate
    ? selectedDayDate.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
    : selectedDate

  return (
    <div className="min-h-screen bg-carbon flex flex-col">
      {/* Header */}
      <header className="bg-surface px-4 pt-14 pb-5 border-b border-cream/10 shrink-0 md:pt-8">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <img src="/logo.svg" alt="Viandas Corp" className="w-8 h-8" />
              <span className="font-serif text-base font-bold text-cream">viandas <span className="text-teal">corp</span></span>
            </div>
          </div>
          <p className="text-cream/50 text-sm">{greeting},</p>
          <h1 className="text-2xl font-bold text-cream leading-tight">{fullName.split(' ')[0]}</h1>
          <p className="text-xs text-cream/30 mt-0.5">{companyName}</p>
        </div>
      </header>

      {/* Week selector */}
      <div className="bg-surface py-3 border-b border-cream/10 shrink-0">
        <div className="max-w-3xl mx-auto">
          <WeekSelector
            days={weekDays}
            selectedDate={selectedDate}
            orderedDates={weekOrderDates}
            logisticsConfig={logisticsConfig}
            onSelect={handleDayChange}
          />
        </div>
      </div>

      {/* Search + filter */}
      <div className="bg-surface border-b border-cream/10 px-4 py-3 shrink-0">
        <div className="max-w-3xl mx-auto flex gap-2 items-center">
          <div className="relative flex-1">
            <svg viewBox="0 0 20 20" fill="currentColor" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
            <input
              type="text"
              placeholder="Buscar plato..."
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-carbon border border-cream/20 rounded-xl text-sm text-cream placeholder:text-cream/30 focus:outline-none focus:border-teal/50"
            />
          </div>
          <div className="flex gap-1.5">
            {([['ALL', 'Todos'], ['MAIN', 'Principal'], ['DESSERT', 'Postre']] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setMenuCatFilter(val)}
                className={`px-3 py-2 rounded-xl text-xs border transition-colors shrink-0 ${
                  menuCatFilter === val
                    ? 'bg-teal text-carbon border-teal font-semibold'
                    : 'border-cream/20 text-cream/60 hover:border-cream/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Day label */}
      <div className="px-4 pt-5 pb-2 shrink-0 max-w-3xl mx-auto w-full">
        <p className="text-sm text-cream/50 capitalize">{dayLabel}</p>
        {orderedMenuIds.length > 0 && (
          <p className="text-xs text-teal mt-0.5">✓ Tenés pedido para este día</p>
        )}
        {!canEdit && !loading && menus.length > 0 && orderedMenuIds.length === 0 && (
          <p className="text-xs text-terracota mt-0.5">El horario de corte ya pasó — pedido no modificable</p>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-28">
        <div className="max-w-3xl mx-auto">
          {loading ? (
            <>
              <SkeletonSection />
              <SkeletonSection />
            </>
          ) : menus.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {mainMenus.length > 0 && (
                <Section title="Platos Principales">
                  <div className="grid grid-cols-2 gap-3 md:hidden">
                    {mainMenus.map((menu) => (
                      <DishCard
                        key={menu.id}
                        menu={menu}
                        isOrdered={orderedMenuIds.includes(menu.id)}
                        onClick={() => setDetailMenu(menu)}
                        disabled={false}
                      />
                    ))}
                  </div>
                  <div className="hidden md:flex flex-col gap-3">
                    {mainMenus.map((menu) => (
                      <DishCardDesktop
                        key={menu.id}
                        menu={menu}
                        isOrdered={orderedMenuIds.includes(menu.id)}
                        onClick={() => setDetailMenu(menu)}
                        disabled={false}
                      />
                    ))}
                  </div>
                </Section>
              )}

              {dessertMenus.length > 0 && (
                <Section title="Postres">
                  <div className="grid grid-cols-2 gap-3 md:hidden">
                    {dessertMenus.map((menu) => (
                      <DishCard
                        key={menu.id}
                        menu={menu}
                        isOrdered={orderedMenuIds.includes(menu.id)}
                        onClick={() => setDetailMenu(menu)}
                        disabled={false}
                      />
                    ))}
                  </div>
                  <div className="hidden md:flex flex-col gap-3">
                    {dessertMenus.map((menu) => (
                      <DishCardDesktop
                        key={menu.id}
                        menu={menu}
                        isOrdered={orderedMenuIds.includes(menu.id)}
                        onClick={() => setDetailMenu(menu)}
                        disabled={false}
                      />
                    ))}
                  </div>
                </Section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Order success modal */}
      {showSuccessModal && confirmedDish && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSuccessModal(false)} />
          <div className="relative bg-surface rounded-t-3xl md:rounded-3xl w-full max-w-lg px-6 pt-8 pb-10">
            <div className="flex justify-center mb-5">
              <div className="w-20 h-20 bg-teal/15 rounded-full flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" className="w-10 h-10 text-teal">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} stroke="currentColor" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>

            <h2 className="text-xl font-bold text-cream text-center mb-1">¡Pedido confirmado!</h2>
            <p className="text-cream/50 text-sm text-center mb-6 capitalize">
              {weekDays.find((d) => toLocalISO(d) === confirmedDish.date)
                ?.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
                ?? confirmedDish.date}
            </p>

            <div className="bg-carbon rounded-2xl p-4 mb-6">
              <p className="text-xs text-cream/40 mb-1">
                {confirmedDish.dish.category === 'MAIN' ? 'Principal' : 'Postre'}
              </p>
              <p className="text-sm font-medium text-cream">{confirmedDish.dish.name}</p>
            </div>

            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full bg-teal text-carbon py-3.5 rounded-xl font-semibold text-sm hover:bg-teal/80 transition-colors"
            >
              Listo
            </button>
          </div>
        </div>
      )}

      {/* Change order confirmation modal */}
      {showChangeConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowChangeConfirm(false)} />
          <div className="relative bg-surface border border-cream/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-cream font-semibold mb-2">¿Cambiar pedido?</h2>
            <p className="text-sm text-cream/50 mb-5">¿Estás seguro de cambiar tu pedido? El plato anterior será reemplazado.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowChangeConfirm(false)}
                className="flex-1 py-2.5 rounded-lg text-sm border border-cream/20 text-cream/60 hover:text-cream transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => { setShowChangeConfirm(false); handleConfirm() }}
                className="flex-1 py-2.5 rounded-lg text-sm bg-teal text-carbon font-semibold hover:bg-teal/80 transition-colors"
              >
                Cambiar pedido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail bottom sheet */}
      <DetailBottomSheet
        dish={detailMenu?.dish ?? null}
        isOrdered={detailMenu ? orderedMenuIds.includes(detailMenu.id) : false}
        canOrder={canEdit}
        loading={detailMenu ? confirmingId === detailMenu.id : false}
        cancelLoading={detailMenu ? cancellingId === detailMenu.id : false}
        error={orderError}
        onConfirm={handleConfirmOrAsk}
        onCancel={handleCancel}
        onClose={() => { setDetailMenu(null); setOrderError(null) }}
      />
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-4">
      <h2 className="text-sm font-semibold text-cream/70 mb-3 uppercase tracking-wide">{title}</h2>
      {children}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      <div className="w-16 h-16 rounded-2xl bg-surface flex items-center justify-center mb-4">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-8 h-8 text-cream/30">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
      </div>
      <p className="text-cream font-semibold mb-1">Sin menú para este día</p>
      <p className="text-cream/40 text-sm">El equipo de cocina aún no publicó el menú para esta fecha.</p>
    </div>
  )
}
