'use server'

import { createAdminClient } from '@/lib/supabase/admin'

export async function packOrder(id: string) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('orders')
    .update({ packed_at: new Date().toISOString() })
    .eq('id', id)
  if (error) return { error: 'Error al embolsar el pedido. Intentá de nuevo.' }
}

export async function unpackOrder(id: string) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('orders')
    .update({ packed_at: null })
    .eq('id', id)
  if (error) return { error: 'Error al desembolsar el pedido. Intentá de nuevo.' }
}
