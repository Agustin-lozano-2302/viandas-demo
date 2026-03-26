'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addDishToMenu(date: string, dish_id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('daily_menus')
    .insert({ date, dish_id })
  if (error) {
    if (error.message.includes('duplicate') || error.message.includes('unique')) {
      return { error: 'Este plato ya está en el menú de este día.' }
    }
    return { error: 'Error al agregar el plato al menú. Intentá de nuevo.' }
  }
  revalidatePath('/backoffice/menu-planner')
}

export async function removeDishFromMenu(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('daily_menus').delete().eq('id', id)
  if (error) return { error: 'Error al quitar el plato del menú. Intentá de nuevo.' }
  revalidatePath('/backoffice/menu-planner')
}

export async function updateStockLimit(id: string, stock_limit: number | null) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('daily_menus')
    .update({ stock_limit })
    .eq('id', id)
  if (error) return { error: 'Error al actualizar el stock. Intentá de nuevo.' }
  revalidatePath('/backoffice/menu-planner')
}
