'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import type { DeliveryStatus } from '@/types'

export async function setDeliveryStatus(id: string, status: DeliveryStatus | null) {
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('orders')
    .update({ delivery_status: status })
    .eq('id', id)
  if (error) return { error: 'Error al actualizar el estado. Intentá de nuevo.' }
}
