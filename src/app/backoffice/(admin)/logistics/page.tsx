import { createClient } from '@/lib/supabase/server'
import { LogisticsClient } from '@/components/backoffice/logistics/LogisticsClient'

export default async function LogisticsPage() {
  const supabase = await createClient()
  const { data: configs } = await supabase.from('logistics_config').select('*').order('day_of_week')
  return <LogisticsClient configs={configs ?? []} />
}
