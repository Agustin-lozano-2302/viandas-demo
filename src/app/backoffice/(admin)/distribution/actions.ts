'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function packOrder(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('orders')
    .update({ packed_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/backoffice/distribution')
}

export async function unpackOrder(id: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('orders')
    .update({ packed_at: null })
    .eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/backoffice/distribution')
}
