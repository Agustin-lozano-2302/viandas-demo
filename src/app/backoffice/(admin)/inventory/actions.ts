'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function setInventory(dish_id: string, value: number | null) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('dishes')
    .update({ inventory: value === null ? null : Math.max(0, value) })
    .eq('id', dish_id)
  if (error) return { error: 'Error al actualizar el inventario.' }
  revalidatePath('/backoffice/inventory')
}
