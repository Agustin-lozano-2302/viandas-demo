'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const TZ = 'America/Argentina/Buenos_Aires'

function toLocalISO(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d)
}

function nowInTZ(): { h: number; m: number; s: number; dayOfWeek: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(new Date())
  const get = (type: string) => parseInt(parts.find((p) => p.type === type)!.value)
  const weekdayStr = parts.find((p) => p.type === 'weekday')!.value
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return {
    h: get('hour'),
    m: get('minute'),
    s: get('second'),
    dayOfWeek: weekdays.indexOf(weekdayStr),
  }
}

// Rule 5: Validate cutoff server-side
async function assertBeforeCutoff(date: string, supabase: Awaited<ReturnType<typeof createClient>>): Promise<string | null> {
  const todayISO = toLocalISO(new Date())

  if (date < todayISO) return 'No podés modificar pedidos de días anteriores.'

  // Fetch settings and logistics config in parallel
  const [{ data: globalSettings }, { data: allConfigs }] = await Promise.all([
    supabase.from('global_settings').select('booking_window_days').single(),
    supabase.from('logistics_config').select('day_of_week, is_operational, cutoff_time'),
  ])

  const bookingWindowDays = globalSettings?.booking_window_days ?? 2

  // Find the calendar date of the N-th operational day from today (same logic as client)
  const operationalDows = new Set(
    (allConfigs ?? []).filter((c) => c.is_operational).map((c) => c.day_of_week)
  )
  let opCount = 0
  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)
  let maxAllowedISO = todayISO
  for (let i = 0; i < 60; i++) {
    if (operationalDows.has(cursor.getDay())) {
      opCount++
      maxAllowedISO = toLocalISO(cursor)
      if (opCount >= bookingWindowDays) break
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  if (date > maxAllowedISO) {
    return `Solo podés pedir con hasta ${bookingWindowDays} ${bookingWindowDays === 1 ? 'día operativo' : 'días operativos'} de antelación.`
  }

  // Today — check cutoff
  if (date === todayISO) {
    const { dayOfWeek, h: curH, m: curM, s: curS } = nowInTZ()
    const config = (allConfigs ?? []).find((c) => c.day_of_week === dayOfWeek)

    if (!config || !config.is_operational) return 'Este día no es operativo.'

    const [ch, cm] = (config.cutoff_time as string).split(':').map(Number)
    const currentSeconds = curH * 3600 + curM * 60 + curS
    const cutoffSeconds = ch * 3600 + cm * 60

    if (currentSeconds >= cutoffSeconds) {
      return `El horario de corte (${(config.cutoff_time as string).slice(0, 5)}) ya pasó. No podés modificar tu pedido.`
    }
  }

  return null
}

export async function confirmOrder(date: string, dailyMenuIds: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'No autenticado.' }

  // Rule 5: cutoff enforcement
  const cutoffError = await assertBeforeCutoff(date, supabase)
  if (cutoffError) return { error: cutoffError }

  // Rule 1: max 2 items total, validated by category
  if (dailyMenuIds.length > 2) {
    return { error: 'Máximo 1 plato principal y 1 postre por día.' }
  }

  let insertRows: object[] = []

  if (dailyMenuIds.length > 0) {
    // Fetch menus with dish info for Rule 1 + Rule 2 (snapshot)
    const { data: menus, error: menuErr } = await supabase
      .from('daily_menus')
      .select('id, dish:dishes(id, name, price, category)')
      .in('id', dailyMenuIds)

    if (menuErr) return { error: 'Error al obtener el menú. Intentá de nuevo.' }

    type MenuRow = { id: string; dish: { id: string; name: string; price: number; category: string } | null }
    const typed = (menus ?? []) as unknown as MenuRow[]

    // Rule 1: enforce max 1 MAIN + 1 DESSERT
    const mains = typed.filter((m) => m.dish?.category === 'MAIN')
    const desserts = typed.filter((m) => m.dish?.category === 'DESSERT')
    if (mains.length > 1) return { error: 'Solo podés elegir 1 plato principal.' }
    if (desserts.length > 1) return { error: 'Solo podés elegir 1 postre.' }
    const unknownDish = typed.filter((m) => !m.dish?.category)
    if (unknownDish.length > 0) return { error: 'Plato no encontrado en el menú.' }

    // Rule 2: snapshot name + price at order time
    insertRows = typed.map((m) => ({
      employee_id: user.id,
      daily_menu_id: m.id,
      date,
      status: 'CONFIRMED',
      dish_name: m.dish?.name ?? null,
      dish_price: m.dish?.price ?? null,
    }))
  }

  // Delete existing orders for this date, then re-insert
  await supabase.from('orders').delete().eq('employee_id', user.id).eq('date', date)

  if (insertRows.length > 0) {
    const { error } = await supabase.from('orders').insert(insertRows)
    if (error) {
      if (error.message.includes('Sin stock')) return { error: 'Uno de los platos ya no tiene stock disponible.' }
      return { error: 'Error al confirmar el pedido. Intentá de nuevo.' }
    }
  }

  revalidatePath('/app/menu')
  revalidatePath('/app/my-week')
}

export async function cancelOrder(date: string, dailyMenuId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'No autenticado.' }

  const cutoffError = await assertBeforeCutoff(date, supabase)
  if (cutoffError) return { error: cutoffError }

  const { error } = await supabase
    .from('orders')
    .delete()
    .eq('employee_id', user.id)
    .eq('date', date)
    .eq('daily_menu_id', dailyMenuId)

  if (error) return { error: 'Error al cancelar el pedido. Intentá de nuevo.' }

  revalidatePath('/app/menu')
  revalidatePath('/app/my-week')
}
