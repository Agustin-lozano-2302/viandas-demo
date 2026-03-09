'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function addDishToMenu(date: string, dish_id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('daily_menus')
    .insert({ date, dish_id })
  if (error) throw new Error(error.message)
  revalidatePath('/backoffice/menu-planner')
}

export async function removeDishFromMenu(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('daily_menus').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/backoffice/menu-planner')
}

export async function updateStockLimit(id: string, stock_limit: number | null) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('daily_menus')
    .update({ stock_limit })
    .eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/backoffice/menu-planner')
}
