import { createClient } from '@/lib/supabase/server'
import { LogisticsClient } from '@/components/backoffice/logistics/LogisticsClient'

export default async function LogisticsPage() {
  const supabase = await createClient()
  const [{ data: configs }, { data: globalSettings }] = await Promise.all([
    supabase.from('logistics_config').select('*').order('day_of_week'),
    supabase.from('global_settings').select('*').single(),
  ])
  return (
    <LogisticsClient
      configs={configs ?? []}
      bookingWindowDays={globalSettings?.booking_window_days ?? 2}
    />
  )
}
