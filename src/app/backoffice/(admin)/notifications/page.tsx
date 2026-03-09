import { createClient } from '@/lib/supabase/server'
import { NotificationsClient } from '@/components/backoffice/notifications/NotificationsClient'

export default async function NotificationsPage() {
  const supabase = await createClient()

  const [{ data: settingsRows }, { data: logs }] = await Promise.all([
    supabase.from('notification_settings').select('*').limit(1),
    supabase
      .from('notification_log')
      .select('*, employee:employees(full_name, dni)')
      .order('sent_at', { ascending: false })
      .limit(100),
  ])

  const settings = settingsRows?.[0]
  if (!settings) {
    return <p className="text-cream/50">Error al cargar configuración.</p>
  }

  return <NotificationsClient settings={settings} logs={logs ?? []} />
}
