'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function saveLogisticsConfig(
  configs: { id: string; cutoff_time: string; is_operational: boolean }[]
) {
  const supabase = await createClient()
  const updates = configs.map(({ id, cutoff_time, is_operational }) =>
    supabase.from('logistics_config').update({ cutoff_time, is_operational }).eq('id', id)
  )
  const results = await Promise.all(updates)
  const failed = results.find((r) => r.error)
  if (failed?.error) return { error: 'Error al guardar la configuración. Intentá de nuevo.' }
  revalidatePath('/backoffice/logistics')
}
