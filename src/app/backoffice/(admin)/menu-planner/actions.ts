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

export async function assignDishToDates(
  dish_id: string,
  datesToAdd: string[],
  datesToRemove: string[]
) {
  const supabase = await createClient()

  if (datesToAdd.length > 0) {
    const { error } = await supabase
      .from('daily_menus')
      .upsert(
        datesToAdd.map((date) => ({ date, dish_id })),
        { onConflict: 'date,dish_id', ignoreDuplicates: true }
      )
    if (error) return { error: 'Error al asignar fechas. Intentá de nuevo.' }
  }

  if (datesToRemove.length > 0) {
    const { error } = await supabase
      .from('daily_menus')
      .delete()
      .eq('dish_id', dish_id)
      .in('date', datesToRemove)
    if (error) return { error: 'Error al quitar fechas. Intentá de nuevo.' }
  }

  revalidatePath('/backoffice/menu-planner')
}
