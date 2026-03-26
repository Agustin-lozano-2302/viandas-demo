'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { NotificationSettings } from '@/types'

export async function saveNotificationSettings(
  id: string,
  data: Pick<NotificationSettings,
    'enabled' |
    'template_order_confirmed' |
    'template_order_reminder' |
    'template_order_delivered'
  >
) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('notification_settings')
    .update(data)
    .eq('id', id)
  if (error) return { error: 'Error al guardar las notificaciones. Intentá de nuevo.' }
  revalidatePath('/backoffice/notifications')
}
