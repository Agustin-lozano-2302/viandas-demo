'use client'

import { useState, useTransition, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { confirmOrder } from '@/app/app/menu/actions'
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
  const todayISO = toLocalISO(new Date())
  const futureDays = days.filter((d) => toLocalISO(d) >= todayISO)

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 px-4 scrollbar-none">
      {futureDays.map((day) => {
        const iso = toLocalISO(day)
        const isSelected = iso === selectedDate
        const isToday = iso === todayISO
        const dow = day.getDay()
        const config = logisticsConfig.find((c) => c.day_of_week === dow)
        const operative = config?.is_operational ?? false
        const hasOrder = orderedDates.includes(iso)

        return (
          <button
            key={iso}
            onClick={() => onSelect(iso)}
            className={`flex flex-col items-center gap-1 px-3 py-2.5 rounded-2xl shrink-0 min-w-[3.5rem] transition-colors ${
              isSelected
                ? 'bg-teal text-carbon'
                : !operative
                ? 'text-cream/20'
                : isToday
                ? 'text-cream bg-surface'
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

function NutritionalInfo({ dish }: { dish: Dish }) {
  if (!dish.kcal && !dish.protein_g && !dish.carbs_g && !dish.fat_g) return null
  return (
    <div className="flex flex-col gap-1 text-right shrink-0">
      {dish.kcal && (
        <span className="text-[10px] font-semibold text-teal/80">{dish.kcal} kcal</span>
      )}
      {dish.protein_g && (
        <span className="text-[10px] text-cream/40">P: {dish.protein_g}g</span>
      )}
      {dish.carbs_g && (
        <span className="text-[10px] text-cream/40">H: {dish.carbs_g}g</span>
      )}
      {dish.fat_g && (
        <span className="text-[10px] text-cream/40">G: {dish.fat_g}g</span>
      )}
    </div>
  )
}

function DishCard({
  menu,
  selected,
  onSelect,
  onDetail,
  disabled,
}: {
  menu: DailyMenu & { dish: Dish }
  selected: boolean
  onSelect: () => void
  onDetail: () => void
  disabled: boolean
}) {
  const dish = menu.dish

  return (
    <div
      onClick={disabled ? undefined : onSelect}
      className={`relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col ${
        selected
          ? 'border-teal shadow-lg shadow-teal/20'
          : 'border-cream/10 hover:border-cream/25'
      } ${disabled ? 'opacity-60 cursor-default' : ''}`}
    >
      {/* Selected checkmark */}
      {selected && (
        <div className="absolute top-2.5 right-2.5 z-10 w-6 h-6 bg-teal rounded-full flex items-center justify-center shadow">
          <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-carbon">
            <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" />
          </svg>
        </div>
      )}

      {/* Photo */}
      <div className="aspect-4/3 bg-carbon overflow-hidden">
          <img src={dish.photo_url  || ""} alt={dish.name} className="w-full h-full object-cover" />
   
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

        <div className="flex items-end justify-between mt-auto pt-1">
          <button
            onClick={(e) => { e.stopPropagation(); onDetail() }}
            className="text-xs text-teal/80 hover:text-teal text-left transition-colors"
          >
            Ver detalle →
          </button>
          {/* Nutritional info on desktop */}
          <div className="hidden sm:block">
            <NutritionalInfo dish={dish} />
          </div>
        </div>
      </div>
    </div>
  )
}

function DishCardDesktop({
  menu,
  selected,
  onSelect,
  onDetail,
  disabled,
}: {
  menu: DailyMenu & { dish: Dish }
  selected: boolean
  onSelect: () => void
  onDetail: () => void
  disabled: boolean
}) {
  const dish = menu.dish

  return (
    <div
      onClick={disabled ? undefined : onSelect}
      className={`relative rounded-2xl overflow-hidden border-2 transition-all cursor-pointer flex gap-0 ${
        selected
          ? 'border-teal shadow-lg shadow-teal/20'
          : 'border-cream/10 hover:border-cream/25'
      } ${disabled ? 'opacity-60 cursor-default' : ''}`}
    >
      {selected && (
        <div className="absolute top-2.5 right-2.5 z-10 w-6 h-6 bg-teal rounded-full flex items-center justify-center shadow">
          <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-carbon">
            <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" />
          </svg>
        </div>
      )}

      {/* Photo */}
      <div className="w-28 shrink-0 bg-carbon overflow-hidden">
          <img src={dish.photo_url || ""} alt={dish.name} className="w-full h-full object-cover" />
      </div>

      {/* Info */}
      <div className="flex-1 p-3 bg-surface flex flex-col gap-1.5">
        <h3 className="text-sm font-semibold text-cream leading-tight pr-8">{dish.name}</h3>
        {dish.allergen_tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {dish.allergen_tags.slice(0, 3).map((t) => (
              <span key={t} className="text-xs px-1.5 py-0.5 rounded-full bg-terracota/15 text-terracota">
                {t}
              </span>
            ))}
          </div>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onDetail() }}
          className="text-xs text-teal/80 hover:text-teal text-left transition-colors mt-auto"
        >
          Ver detalle →
        </button>
      </div>

      {/* Nutritional sidebar */}
      <div className="shrink-0 w-20 bg-carbon/40 border-l border-cream/10 flex flex-col items-center justify-center gap-1 px-2 py-3">
      
          <>
            <span className="text-xs font-bold text-teal">{dish.kcal}</span>
            <span className="text-[9px] text-cream/40 uppercase tracking-wide">kcal</span>
          </>
      
        {dish.protein_g && <span className="text-[9px] text-cream/40">P {dish.protein_g}g</span>}
        {dish.carbs_g && <span className="text-[9px] text-cream/40">H {dish.carbs_g}g</span>}
        {dish.fat_g && <span className="text-[9px] text-cream/40">G {dish.fat_g}g</span>}
      </div>
    </div>
  )
}

function StickyFooter({
  mainDish,
  dessertDish,
  onConfirm,
  loading,
  canEdit,
}: {
  mainDish: Dish | null
  dessertDish: Dish | null
  onConfirm: () => void
  loading: boolean
  canEdit: boolean
}) {
  if (!mainDish && !dessertDish) return null
  if (!canEdit) return null

  const summary = [
    mainDish ? '1 Principal' : null,
    dessertDish ? '1 Postre' : null,
  ]
    .filter(Boolean)
    .join(' + ')

  return (
    <div className="fixed inset-x-0 bottom-16 z-30 px-4 pb-3 md:bottom-4 md:max-w-xl md:mx-auto md:left-0 md:right-0">
      <div className="bg-surface border border-cream/10 rounded-2xl p-4 shadow-2xl flex items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-cream/50">{summary}</p>
          <p className="text-sm text-cream/70">Confirmá tu pedido</p>
        </div>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="bg-teal text-carbon font-semibold px-5 py-3 rounded-xl text-sm hover:bg-teal/80 transition-colors disabled:opacity-50 shrink-0"
        >
          {loading ? 'Confirmando...' : 'Confirmar Pedido'}
        </button>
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
  const [weekOrderDates, setWeekOrderDates] = useState(initialWeekOrderDates)
  const [loading, setLoading] = useState(false)
  const [confirming, startConfirming] = useTransition()
  const [detailMenu, setDetailMenu] = useState<(DailyMenu & { dish: Dish }) | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [confirmedSnapshot, setConfirmedSnapshot] = useState<{ main: Dish | null; dessert: Dish | null; date: string } | null>(null)

  // One order per day: track if the current day already has orders
  const [hasExistingOrder, setHasExistingOrder] = useState(initialOrderedMenuIds.length > 0)

  // Selection state — pre-filled from existing orders
  const initialMain = initialMenus.find(
    (m) => initialOrderedMenuIds.includes(m.id) && m.dish.category === 'MAIN'
  )?.id ?? null
  const initialDessert = initialMenus.find(
    (m) => initialOrderedMenuIds.includes(m.id) && m.dish.category === 'DESSERT'
  )?.id ?? null

  const [selectedMainId, setSelectedMainId] = useState<string | null>(initialMain)
  const [selectedDessertId, setSelectedDessertId] = useState<string | null>(initialDessert)

  const supabase = createClient()
  // canEdit: must be within time window AND not have already ordered
  const canEdit = isEditable(selectedDate, logisticsConfig) && !hasExistingOrder

  const handleDayChange = useCallback(async (date: string) => {
    if (date === selectedDate) return
    setSelectedDate(date)
    setSelectedMainId(null)
    setSelectedDessertId(null)
    setConfirmed(false)
    setLoading(true)

    const [{ data: newMenus }, { data: newOrders }] = await Promise.all([
      supabase.from('daily_menus').select('*, dish:dishes(*)').eq('date', date),
      supabase.from('orders').select('daily_menu_id').eq('employee_id', employeeId).eq('date', date),
    ])

    const menus = (newMenus ?? []) as (DailyMenu & { dish: Dish })[]
    const orderedIds = (newOrders ?? []).map((o: { daily_menu_id: string }) => o.daily_menu_id)

    setMenus(menus)
    setHasExistingOrder(orderedIds.length > 0)
    setSelectedMainId(menus.find((m) => orderedIds.includes(m.id) && m.dish.category === 'MAIN')?.id ?? null)
    setSelectedDessertId(menus.find((m) => orderedIds.includes(m.id) && m.dish.category === 'DESSERT')?.id ?? null)
    setLoading(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, employeeId])

  function selectMain(menuId: string) {
    if (hasExistingOrder) return
    setSelectedMainId((prev) => (prev === menuId ? null : menuId))
    setConfirmed(false)
  }

  function selectDessert(menuId: string) {
    if (hasExistingOrder) return
    setSelectedDessertId((prev) => (prev === menuId ? null : menuId))
    setConfirmed(false)
  }

  function handleConfirm() {
    const ids = [selectedMainId, selectedDessertId].filter(Boolean) as string[]
    const snapshot = { main: mainDish, dessert: dessertDish, date: selectedDate }
    startConfirming(async () => {
      await confirmOrder(selectedDate, ids)
      setWeekOrderDates((prev) =>
        ids.length > 0
          ? [...new Set([...prev, selectedDate])]
          : prev.filter((d) => d !== selectedDate)
      )
      setHasExistingOrder(true)
      setConfirmed(true)
      setConfirmedSnapshot(snapshot)
      setShowSuccessModal(true)
    })
  }

  const mainMenus = menus.filter((m) => m.dish.category === 'MAIN')
  const dessertMenus = menus.filter((m) => m.dish.category === 'DESSERT')
  const mainDish = menus.find((m) => m.id === selectedMainId)?.dish ?? null
  const dessertDish = menus.find((m) => m.id === selectedDessertId)?.dish ?? null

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

      {/* Day label */}
      <div className="px-4 pt-5 pb-2 shrink-0 max-w-3xl mx-auto w-full">
        <p className="text-sm text-cream/50 capitalize">{dayLabel}</p>
        {confirmed && (
          <p className="text-xs text-teal mt-0.5">✓ Pedido confirmado</p>
        )}
        {hasExistingOrder && !confirmed && (
          <p className="text-xs text-teal mt-0.5">✓ Ya tenés un pedido para este día</p>
        )}
        {!canEdit && !loading && !hasExistingOrder && menus.length > 0 && (
          <p className="text-xs text-terracota mt-0.5">El horario de corte ya pasó — pedido no modificable</p>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-40 md:pb-24">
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
                  {/* Mobile: 2-col grid; Desktop: list with nutritional sidebar */}
                  <div className="grid grid-cols-2 gap-3 md:hidden">
                    {mainMenus.map((menu) => (
                      <DishCard
                        key={menu.id}
                        menu={menu}
                        selected={selectedMainId === menu.id}
                        onSelect={() => selectMain(menu.id)}
                        onDetail={() => setDetailMenu(menu)}
                        disabled={!canEdit}
                      />
                    ))}
                  </div>
                  <div className="hidden md:flex flex-col gap-3">
                    {mainMenus.map((menu) => (
                      <DishCardDesktop
                        key={menu.id}
                        menu={menu}
                        selected={selectedMainId === menu.id}
                        onSelect={() => selectMain(menu.id)}
                        onDetail={() => setDetailMenu(menu)}
                        disabled={!canEdit}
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
                        selected={selectedDessertId === menu.id}
                        onSelect={() => selectDessert(menu.id)}
                        onDetail={() => setDetailMenu(menu)}
                        disabled={!canEdit}
                      />
                    ))}
                  </div>
                  <div className="hidden md:flex flex-col gap-3">
                    {dessertMenus.map((menu) => (
                      <DishCardDesktop
                        key={menu.id}
                        menu={menu}
                        selected={selectedDessertId === menu.id}
                        onSelect={() => selectDessert(menu.id)}
                        onDetail={() => setDetailMenu(menu)}
                        disabled={!canEdit}
                      />
                    ))}
                  </div>
                </Section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Sticky footer */}
      <StickyFooter
        mainDish={mainDish}
        dessertDish={dessertDish}
        onConfirm={handleConfirm}
        loading={confirming}
        canEdit={canEdit}
      />

      {/* Order success modal */}
      {showSuccessModal && confirmedSnapshot && (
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
              {weekDays.find((d) => toLocalISO(d) === confirmedSnapshot.date)
                ?.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
                ?? confirmedSnapshot.date}
            </p>

            <div className="bg-carbon rounded-2xl p-4 mb-6 flex flex-col gap-3">
              {confirmedSnapshot.main && (
                <div className="flex items-center gap-3">
                  <div>
                    <p className="text-xs text-cream/40 mb-0.5">Principal</p>
                    <p className="text-sm font-medium text-cream">{confirmedSnapshot.main.name}</p>
                  </div>
                </div>
              )}
              {confirmedSnapshot.main && confirmedSnapshot.dessert && (
                <div className="border-t border-cream/10" />
              )}
              {confirmedSnapshot.dessert && (
                <div className="flex items-center gap-3">
                  <div>
                    <p className="text-xs text-cream/40 mb-0.5">Postre</p>
                    <p className="text-sm font-medium text-cream">{confirmedSnapshot.dessert.name}</p>
                  </div>
                </div>
              )}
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

      {/* Detail bottom sheet */}
      <DetailBottomSheet
        dish={detailMenu?.dish ?? null}
        isSelected={
          detailMenu?.id === selectedMainId || detailMenu?.id === selectedDessertId
        }
        onSelect={() => {
          if (!detailMenu) return
          if (detailMenu.dish.category === 'MAIN') selectMain(detailMenu.id)
          else selectDessert(detailMenu.id)
        }}
        onClose={() => setDetailMenu(null)}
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
