'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { DishCategory } from '@/types'

export interface DishInput {
  name: string
  description: string | null
  photo_url: string | null
  price: number
  category: DishCategory
  allergen_tags: string[]
  kcal: number | null
  protein_g: number | null
  carbs_g: number | null
  fat_g: number | null
  protein_pct: number
  vegetables_pct: number
  carbs_pct: number
}

export async function createDish(data: DishInput) {
  const supabase = await createClient()
  const { error } = await supabase.from('dishes').insert(data)
  if (error) {
    if (error.message.includes('duplicate') || error.message.includes('unique')) {
      return { error: 'Ya existe un plato con ese nombre.' }
    }
    return { error: 'Error al crear el plato. Intentá de nuevo.' }
  }
  revalidatePath('/backoffice/dishes')
}

export async function updateDish(id: string, data: DishInput) {
  const supabase = await createClient()
  const { error } = await supabase.from('dishes').update(data).eq('id', id)
  if (error) return { error: 'Error al actualizar el plato. Intentá de nuevo.' }
  revalidatePath('/backoffice/dishes')
}

export async function softDeleteDish(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('dishes')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  if (error) return { error: 'Error al eliminar el plato. Intentá de nuevo.' }
  revalidatePath('/backoffice/dishes')
}

export async function restoreDish(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('dishes')
    .update({ deleted_at: null })
    .eq('id', id)
  if (error) return { error: 'Error al restaurar el plato. Intentá de nuevo.' }
  revalidatePath('/backoffice/dishes')
}
